from datetime import datetime, timedelta


def create_schedule(tasks):
    start_time = datetime.strptime("09:00", "%H:%M")
    end_time = datetime.strptime("18:00", "%H:%M")

    schedule = []
    occupied = []
    flexible_tasks = []

    # Разделяем задачи на фиксированные и гибкие.
    for task in tasks:
        if task.is_completed:
            continue

        if task.start_time is None:
            flexible_tasks.append(task)
            continue

        task_start = datetime.strptime(
            task.start_time.strftime("%H:%M"),
            "%H:%M",
        )

        if task.end_time is not None:
            task_end = datetime.strptime(
                task.end_time.strftime("%H:%M"),
                "%H:%M",
            )
        else:
            if task.duration <= 0:
                continue

            task_end = task_start + timedelta(minutes=task.duration)

        # Проверяем границы рабочего дня и длительность.
        if task_start < start_time or task_end > end_time or task_end <= task_start:
            continue

        # Проверяем дедлайн фиксированной задачи.
        if task.deadline_time is not None:
            deadline = datetime.strptime(
                task.deadline_time.strftime("%H:%M"),
                "%H:%M",
            )

            if task_end > deadline:
                continue

        occupied.append((task_start, task_end, task))

    # Сортируем фиксированные задачи.
    occupied.sort(
        key=lambda item: (
            item[0],
            item[1],
            item[2].id or 0,
        )
    )

    valid_occupied = []

    for task_start, task_end, task in occupied:
        # Не допускаем пересечения фиксированных задач.
        if valid_occupied and task_start < valid_occupied[-1][1]:
            continue

        valid_occupied.append((task_start, task_end))

        schedule.append(
            {
                "task_id": task.id,
                "title": task.title,
                "start_time": task_start.strftime("%H:%M"),
                "end_time": task_end.strftime("%H:%M"),
            }
        )

    # Один раз формируем список свободных промежутков.
    free_slots = []
    current_time = start_time

    for busy_start, busy_end in valid_occupied:
        if current_time < busy_start:
            free_slots.append((current_time, busy_start))

        current_time = max(current_time, busy_end)

    if current_time < end_time:
        free_slots.append((current_time, end_time))

    # Сортируем гибкие задачи по дедлайну,
    # приоритету и ID.
    def task_sort_key(task):
        if task.deadline_time is not None:
            deadline = datetime.strptime(
                task.deadline_time.strftime("%H:%M"),
                "%H:%M",
            )
        else:
            deadline = end_time

        return (
            deadline,
            -task.priority,
            task.id or 0,
        )

    flexible_tasks.sort(key=task_sort_key)

    # Распределяем гибкие задачи по свободным промежуткам.
    for task in flexible_tasks:
        if task.duration <= 0:
            continue

        duration = timedelta(minutes=task.duration)

        deadline = None

        if task.deadline_time is not None:
            deadline = datetime.strptime(
                task.deadline_time.strftime("%H:%M"),
                "%H:%M",
            )

        # Ищем первый промежуток, в который помещается задача.
        for index, (slot_start, slot_end) in enumerate(free_slots):
            task_end = slot_start + duration

            # Если промежуток слишком короткий,
            # проверяем следующий.
            if task_end > slot_end:
                continue

            # Более поздние промежутки не помогут,
            # если дедлайн уже не соблюдается.
            if deadline is not None and task_end > deadline:
                break

            schedule.append(
                {
                    "task_id": task.id,
                    "title": task.title,
                    "start_time": slot_start.strftime("%H:%M"),
                    "end_time": task_end.strftime("%H:%M"),
                }
            )

            # Обновляем свободный промежуток без
            # повторной сортировки всех интервалов.
            if task_end == slot_end:
                free_slots.pop(index)
            else:
                free_slots[index] = (task_end, slot_end)

            break

    # Итоговая сортировка расписания.
    schedule.sort(
        key=lambda item: (
            item["start_time"],
            item["end_time"],
            item["task_id"] or 0,
        )
    )

    return schedule
