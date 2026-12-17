"""Generate the actual counter output and timeline locally, no server calls."""
import argparse
import json
import math
import subprocess
from pathlib import Path

import cv2
import imageio_ffmpeg
from ultralytics import YOLO


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", required=True)
    parser.add_argument("--model", required=True)
    parser.add_argument("--out", required=True, type=Path)
    parser.add_argument("--line", type=float, default=0.60)
    args = parser.parse_args()
    if not 0 < args.line < 1:
        parser.error("--line must be between 0 and 1")
    args.out.mkdir(parents=True, exist_ok=True)
    cap = cv2.VideoCapture(args.source)
    if not cap.isOpened():
        raise RuntimeError("Cannot open source")
    fps = cap.get(cv2.CAP_PROP_FPS)
    if not math.isfinite(fps) or fps <= 0:
        fps = 25.0
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    if width <= 0 or height <= 0:
        raise RuntimeError("Cannot read video dimensions")
    line = int(height * args.line)
    margin = max(1, int(height * .01))
    model = YOLO(args.model)
    tmp = args.out / "bus12.tmp.mp4"
    encoder = subprocess.Popen([
        imageio_ffmpeg.get_ffmpeg_exe(), "-y", "-loglevel", "error",
        "-f", "rawvideo", "-pixel_format", "bgr24",
        "-video_size", f"{width}x{height}", "-framerate", str(fps),
        "-i", "-", "-an", "-vf", "pad=ceil(iw/2)*2:ceil(ih/2)*2",
        "-c:v", "libx264", "-preset", "fast", "-crf", "23",
        "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(tmp)
    ], stdin=subprocess.PIPE)
    seen_above = set()
    counted = set()
    events = [{"time": 0, "people_count": 65}]
    frame_index = 0
    try:
        while True:
            ok, frame = cap.read()
            if not ok:
                break
            result = model.track(frame, persist=True, classes=[0], conf=.15,
                                 imgsz=960, tracker="bytetrack.yaml", verbose=False)[0]
            # Publish a coarse preview instead of the raw surveillance footage.
            # Use only video cleared for public demo; this is not guaranteed anonymization.
            preview = frame.copy()
            before = len(counted)
            if result.boxes.id is not None:
                for box, tid in zip(result.boxes.xyxy.tolist(), result.boxes.id.int().tolist()):
                    x1, y1, x2, y2 = box
                    cy = (y1 + y2) / 2
                    if cy < line - margin:
                        seen_above.add(tid)
                    elif cy > line + margin and tid in seen_above:
                        counted.add(tid)
                    cv2.rectangle(preview, (int(x1), int(y1)), (int(x2), int(y2)),
                                  (0, 220, 0), 2)
            timestamp = frame_index / fps
            if len(counted) != before:
                events.append({"time": timestamp, "people_count": 65 + len(counted)})
                print(f"{timestamp:.2f}s | passengers {len(counted)}", flush=True)
            cv2.line(preview, (0, line), (width, line), (255, 255, 255), 2)
            cv2.putText(preview, f"IN: {len(counted)}  |  TOTAL: {65 + len(counted)}/70", (12, 28),
                        cv2.FONT_HERSHEY_SIMPLEX, max(.45, width/900), (0, 255, 0), 2)
            assert encoder.stdin is not None
            encoder.stdin.write(preview.tobytes())
            frame_index += 1
            if frame_index / fps > 900:
                raise RuntimeError("Replay must be under 15 minutes")
    finally:
        cap.release()
        if encoder.stdin is not None:
            encoder.stdin.close()
        exit_code = encoder.wait()
    if exit_code or not frame_index:
        raise RuntimeError("Video encoding failed or video is empty")
    duration = frame_index / fps
    tmp.replace(args.out / "bus12.mp4")
    (args.out / "bus12.json").write_text(json.dumps({
        "vehicle_id": 1, "duration": duration, "events": events,
        "mode": "boarding_only", "origin": "recorded_yolo"
    }, indent=2))
    print(f"Finished: {len(counted)} passengers, {duration:.1f}s")


if __name__ == "__main__":
    main()
