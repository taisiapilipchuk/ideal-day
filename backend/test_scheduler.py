import unittest
from datetime import time
from types import SimpleNamespace

from scheduler import create_schedule


def make_task(
    task_id,
    title=None,
    *,
    is_completed=False,
    start_time=None,
    end_time=None,
    duration=60,
    deadline_time=None,
    priority=1,
):
    return SimpleNamespace(
        id=task_id,
        title=title or f"Task {task_id}",
        is_completed=is_completed,
        start_time=start_time,
        end_time=end_time,
        duration=duration,
        deadline_time=deadline_time,
        priority=priority,
    )


class CreateScheduleTests(unittest.TestCase):

    def test_completed_tasks_are_excluded(self):
        tasks = [
            make_task(1, is_completed=True),
            make_task(2, duration=60),
        ]

        result = create_schedule(tasks)

        self.assertEqual([item["task_id"] for item in result], [2])

    def test_flexible_tasks_are_scheduled_sequentially(self):
        result = create_schedule(
            [
                make_task(1, duration=60),
                make_task(2, duration=30),
            ]
        )

        self.assertEqual(
            [(x["start_time"], x["end_time"]) for x in result],
            [("09:00", "10:00"), ("10:00", "10:30")],
        )

    def test_fixed_task_blocks_flexible_task(self):
        fixed = make_task(
            1,
            start_time=time(10, 0),
            end_time=time(11, 0),
        )
        flexible = make_task(2, duration=120)

        result = create_schedule([fixed, flexible])
        by_id = {x["task_id"]: x for x in result}

        self.assertEqual(
            (by_id[2]["start_time"], by_id[2]["end_time"]),
            ("11:00", "13:00"),
        )

    def test_fixed_tasks_that_touch_are_kept(self):
        tasks = [
            make_task(1, start_time=time(9), end_time=time(10)),
            make_task(2, start_time=time(10), end_time=time(11)),
        ]

        result = create_schedule(tasks)

        self.assertEqual(
            [x["task_id"] for x in result],
            [1, 2],
        )

    def test_overlapping_fixed_task_is_excluded(self):
        tasks = [
            make_task(1, start_time=time(9), end_time=time(10, 30)),
            make_task(2, start_time=time(10), end_time=time(11)),
        ]

        result = create_schedule(tasks)

        self.assertEqual([x["task_id"] for x in result], [1])

    def test_tasks_outside_working_day_are_excluded(self):
        tasks = [
            make_task(1, start_time=time(8), end_time=time(9)),
            make_task(2, start_time=time(17, 30), end_time=time(18, 30)),
        ]

        self.assertEqual(create_schedule(tasks), [])

    def test_flexible_task_missing_deadline_is_excluded_when_it_misses_deadline(self):
        task = make_task(
            1,
            duration=60,
            deadline_time=time(9, 30),
        )

        self.assertEqual(create_schedule([task]), [])

    def test_flexible_tasks_are_sorted_by_priority_and_id(self):
        tasks = [
            make_task(3, duration=30, deadline_time=time(12), priority=3),
            make_task(2, duration=30, deadline_time=time(12), priority=3),
            make_task(1, duration=30, deadline_time=time(12), priority=5),
        ]

        result = create_schedule(tasks)

        self.assertEqual(
            [x["task_id"] for x in result],
            [1, 2, 3],
        )

    def test_non_positive_duration_is_excluded(self):
        task = make_task(1, duration=0)

        self.assertEqual(create_schedule([task]), [])

    def test_fixed_task_must_finish_before_deadline(self):
        task = make_task(
            1,
            start_time=time(10),
            end_time=time(11),
            deadline_time=time(10, 30),
        )

        self.assertEqual(create_schedule([task]), [])

    def test_flexible_task_without_deadline_is_scheduled(self):
        task = make_task(
            1,
            duration=30,
            deadline_time=None,
        )

        result = create_schedule([task])

        self.assertEqual(len(result), 1)
        self.assertEqual(result[0]["start_time"], "09:00")
        self.assertEqual(result[0]["end_time"], "09:30")

    def test_flexible_task_fits_before_fixed_task(self):
        tasks = [
            make_task(1, start_time=time(10), end_time=time(11)),
            make_task(2, duration=60),
        ]

        result = create_schedule(tasks)
        by_id = {x["task_id"]: x for x in result}

        self.assertEqual(
            (by_id[2]["start_time"], by_id[2]["end_time"]),
            ("09:00", "10:00"),
        )

    def test_flexible_task_fits_after_fixed_task(self):
        tasks = [
            make_task(1, start_time=time(9), end_time=time(10, 30)),
            make_task(2, duration=60),
        ]

        result = create_schedule(tasks)
        by_id = {x["task_id"]: x for x in result}

        self.assertEqual(
            (by_id[2]["start_time"], by_id[2]["end_time"]),
            ("10:30", "11:30"),
        )

    def test_fixed_task_without_end_time_uses_duration(self):
        task = make_task(
            1,
            start_time=time(10),
            end_time=None,
            duration=60,
        )

        result = create_schedule([task])

        self.assertEqual(result[0]["start_time"], "10:00")
        self.assertEqual(result[0]["end_time"], "11:00")

    def test_flexible_task_can_end_exactly_at_deadline(self):
        task = make_task(
            1,
            duration=60,
            deadline_time=time(10),
        )

        result = create_schedule([task])

        self.assertEqual(len(result), 1)
        self.assertEqual(result[0]["end_time"], "10:00")

    def test_task_is_excluded_when_no_slot_is_long_enough(self):
        tasks = [
            make_task(1, start_time=time(9), end_time=time(17)),
            make_task(2, duration=120),
        ]

        result = create_schedule(tasks)

        self.assertEqual([x["task_id"] for x in result], [1])

    def test_fixed_task_with_zero_duration_is_excluded(self):
        task = make_task(
            1,
            start_time=time(10),
            end_time=time(10),
        )

        self.assertEqual(create_schedule([task]), [])

    def test_flexible_task_fits_between_two_fixed_tasks(self):
        tasks = [
            make_task(1, start_time=time(10), end_time=time(11)),
            make_task(2, start_time=time(13), end_time=time(14)),
            make_task(3, duration=120),
        ]

        result = create_schedule(tasks)
        by_id = {x["task_id"]: x for x in result}

        self.assertEqual(
            (by_id[3]["start_time"], by_id[3]["end_time"]),
            ("11:00", "13:00"),
        )

    def test_empty_task_list_returns_empty_schedule(self):
        self.assertEqual(create_schedule([]), [])


if __name__ == "__main__":
    unittest.main(verbosity=2)
