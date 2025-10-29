// Vanilla JS client: fetch tasks, render list of tasks, add task form, toggle done, delete task

async function fetchTasks() {
    const response = await fetch('/api/tasks');
    const tasks = await response.json();
    return tasks;
}

async function addTask(title) {
    const response = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title }),
    });
    const task = await response.json();
    return task;
}

async function toggleTaskDone(id) {
    const response = await fetch(`/api/tasks/${id}`, {
        method: 'PATCH',
    });
    const task = await response.json();
    return task;
}

async function deleteTask(id) {
    const response = await fetch(`/api/tasks/${id}`, {
        method: 'DELETE',
    });
    if (response.ok) {
        return;
    }
    const error = await response.json();
    throw new Error(error.message);
}

async function updateTask(id, title, done) {
    const body = {};
    if (title !== undefined) body.title = title;
    if (done !== undefined) body.done = done;
    
    const response = await fetch(`/api/tasks/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
    });
    const task = await response.json();
    return task;
}

// Render tasks to the DOM
function renderTasks(tasks) {
    const tasksList = document.getElementById('tasks');
    tasksList.innerHTML = ''; // Clear existing tasks
    
    tasks.forEach(task => {
        const li = document.createElement('li');
        li.dataset.id = task.id;
        li.style.marginBottom = '10px';
        li.style.display = 'flex';
        li.style.alignItems = 'center';
        li.style.gap = '10px';
        
        // Checkbox for done status
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.checked = task.done;
        checkbox.addEventListener('change', async () => {
            await toggleTaskDone(task.id);
            await loadAndRenderTasks();
        });
        
        // Add task title with strikethrough if done
        const titleSpan = document.createElement('span');
        titleSpan.textContent = task.title;
        titleSpan.style.flex = '1';
        titleSpan.style.textDecoration = task.done ? 'line-through' : 'none';
        titleSpan.style.color = task.done ? '#888' : '#000';
        
        // Edit button
        const editBtn = document.createElement('button');
        editBtn.textContent = 'Edit';
        editBtn.addEventListener('click', async () => {
            const newTitle = prompt('Edit task title:', task.title);
            if (newTitle && newTitle.trim() !== '' && newTitle !== task.title) {
                try {
                    await updateTask(task.id, newTitle.trim());
                    await loadAndRenderTasks();
                } catch (error) {
                    console.error('Error updating task:', error);
                    alert('Failed to update task. Please try again.');
                }
            }
        });
        
        // Delete button
        const deleteBtn = document.createElement('button');
        deleteBtn.textContent = 'Delete';
        deleteBtn.addEventListener('click', async () => {
            if (confirm(`Delete task: "${task.title}"?`)) {
                await deleteTask(task.id);
                await loadAndRenderTasks();
            }
        });
        
        li.appendChild(checkbox);
        li.appendChild(titleSpan);
        li.appendChild(editBtn);
        li.appendChild(deleteBtn);
        tasksList.appendChild(li);
    });
}

// Load tasks and render them
async function loadAndRenderTasks() {
    try {
        const tasks = await fetchTasks();
        renderTasks(tasks);
    } catch (error) {
        console.error('Error loading tasks:', error);
    }
}

// Handle form submission
document.getElementById('add').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const titleInput = document.getElementById('title');
    const title = titleInput.value.trim();
    
    if (!title) {
        return;
    }
    
    try {
        await addTask(title);
        titleInput.value = ''; // Clear input
        await loadAndRenderTasks(); // Refresh the list
    } catch (error) {
        console.error('Error adding task:', error);
        alert('Failed to add task. Please try again.');
    }
});

// Load tasks when page loads
loadAndRenderTasks();
