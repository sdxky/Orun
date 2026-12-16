# Occupancy levels by passenger count, as in the Figma spec frame «цвета».
# Mirrors frontend/src/data/levels.ts: keep the two in sync.

# (level, lowest passenger count of the level, inclusive), ascending.
LEVELS = [
    ("FREE", 0),        # до 28: есть сидячие места
    ("STANDING", 29),   # 29–70: только стоя
    ("HEAVY", 71),      # 71–90: сильно забит
    ("FULL", 91),       # 91+: битком
]

LEVEL_IDS = [level for level, _ in LEVELS]

# Levels for which a less crowded alternative is suggested.
CROWDED = {"HEAVY", "FULL"}


def level_of(people_count: int) -> str:

    found = LEVELS[0][0]

    for level, minimum in LEVELS:
        if people_count >= minimum:
            found = level

    return found
