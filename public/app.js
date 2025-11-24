// Task Manager Client - Vanilla JS
const API_BASE = '/api/tasks';

// State
let tasks = [];

// DOM Elements
const tasksList = document.getElementById('tasks');
const addForm = document.getElementById('add');
const titleInput = document.getElementById('title');

// Fetch and display all tasks
async function fetchTasks() {
    try {
        const response = await fetch(API_BASE);
        if (!response.ok) {
            throw new Error(`Failed to fetch tasks: ${response.status}`);
        }
        tasks = await response.json();
        renderTasks();
    } catch (error) {
        console.error('Error fetching tasks:', error);
        alert('Failed to load tasks. Please try again.');
    }
}

// Render tasks list - using safe DOM methods to prevent XSS
function renderTasks() {
    // Clear existing tasks
    tasksList.innerHTML = '';

    if (tasks.length === 0) {
        const emptyMessage = document.createElement('li');
        emptyMessage.textContent = 'No tasks yet. Add one above!';
        emptyMessage.style.fontStyle = 'italic';
        emptyMessage.style.color = '#666';
        tasksList.appendChild(emptyMessage);
        return;
    }

    // Render each task
    tasks.forEach(task => {
        const li = document.createElement('li');
        li.dataset.taskId = task.id;
        li.style.marginBottom = '8px';
        
        // Checkbox for done status
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.checked = task.done;
        checkbox.addEventListener('change', () => toggleTask(task.id, checkbox.checked));
        
        // Task title - using textContent to prevent XSS
        const titleSpan = document.createElement('span');
        titleSpan.textContent = task.title;
        titleSpan.style.cursor = 'pointer';
        titleSpan.title = 'Double-click to edit';
        if (task.done) {
            titleSpan.style.textDecoration = 'line-through';
            titleSpan.style.color = '#999';
        }
        
        // Double-click to edit
        titleSpan.addEventListener('dblclick', () => startEdit(task.id, titleSpan));
        
        // Edit button
        const editBtn = document.createElement('button');
        editBtn.textContent = 'Edit';
        editBtn.style.marginLeft = '10px';
        editBtn.addEventListener('click', () => startEdit(task.id, titleSpan));
        
        // Delete button
        const deleteBtn = document.createElement('button');
        deleteBtn.textContent = 'Delete';
        deleteBtn.style.marginLeft = '5px';
        deleteBtn.addEventListener('click', () => deleteTask(task.id));
        
        // Assemble the list item
        li.appendChild(checkbox);
        li.appendChild(document.createTextNode(' '));
        li.appendChild(titleSpan);
        li.appendChild(editBtn);
        li.appendChild(deleteBtn);
        
        tasksList.appendChild(li);
    });
}

// Add a new task
async function addTask(title) {
    try {
        const response = await fetch(API_BASE, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ title, done: false }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error?.[0]?.message || 'Failed to add task');
        }

        const newTask = await response.json();
        tasks.push(newTask);
        renderTasks();
        titleInput.value = '';
    } catch (error) {
        console.error('Error adding task:', error);
        alert(`Failed to add task: ${error.message}`);
    }
}

// Start editing a task
function startEdit(taskId, titleSpan) {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;
    
    // Create input field - value is safely set via property
    const input = document.createElement('input');
    input.type = 'text';
    input.value = task.title;
    input.style.width = '200px';
    
    // Create save button
    const saveBtn = document.createElement('button');
    saveBtn.textContent = 'Save';
    saveBtn.style.marginLeft = '5px';
    
    // Create cancel button
    const cancelBtn = document.createElement('button');
    cancelBtn.textContent = 'Cancel';
    cancelBtn.style.marginLeft = '5px';
    
    // Replace title span with input
    const li = titleSpan.parentElement;
    li.replaceChild(input, titleSpan);
    
    // Add save and cancel buttons
    const editBtn = li.querySelector('button');
    li.insertBefore(saveBtn, editBtn);
    li.insertBefore(cancelBtn, editBtn);
    
    // Hide original edit and delete buttons
    const buttons = li.querySelectorAll('button');
    buttons.forEach(btn => {
        if (btn !== saveBtn && btn !== cancelBtn) {
            btn.style.display = 'none';
        }
    });
    
    input.focus();
    input.select();
    
    // Save handler
    const save = () => {
        const newTitle = input.value.trim();
        if (newTitle && newTitle !== task.title) {
            editTask(taskId, newTitle);
        } else {
            renderTasks();
        }
    };
    
    // Cancel handler
    const cancel = () => {
        renderTasks();
    };
    
    saveBtn.addEventListener('click', save);
    cancelBtn.addEventListener('click', cancel);
    
    // Save on Enter, cancel on Escape
    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            save();
        } else if (e.key === 'Escape') {
            cancel();
        }
    });
}

// Edit a task title
async function editTask(taskId, newTitle) {
    try {
        const response = await fetch(`${API_BASE}/${taskId}`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ title: newTitle }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error?.[0]?.message || 'Failed to update task');
        }

        const updatedTask = await response.json();
        const taskIndex = tasks.findIndex(t => t.id === taskId);
        if (taskIndex !== -1) {
            tasks[taskIndex] = updatedTask;
            renderTasks();
        }
    } catch (error) {
        console.error('Error editing task:', error);
        alert(`Failed to update task: ${error.message}`);
        await fetchTasks();
    }
}

// Toggle task done status
async function toggleTask(taskId, done) {
    try {
        const response = await fetch(`${API_BASE}/${taskId}`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ done }),
        });

        if (!response.ok) {
            throw new Error('Failed to update task');
        }

        const updatedTask = await response.json();
        const taskIndex = tasks.findIndex(t => t.id === taskId);
        if (taskIndex !== -1) {
            tasks[taskIndex] = updatedTask;
            renderTasks();
        }
    } catch (error) {
        console.error('Error toggling task:', error);
        alert('Failed to update task. Please try again.');
        // Revert checkbox state
        await fetchTasks();
    }
}

// Delete a task
async function deleteTask(taskId) {
    if (!confirm('Are you sure you want to delete this task?')) {
        return;
    }

    try {
        const response = await fetch(`${API_BASE}/${taskId}`, {
            method: 'DELETE',
        });

        if (!response.ok) {
            throw new Error('Failed to delete task');
        }

        tasks = tasks.filter(t => t.id !== taskId);
        renderTasks();
    } catch (error) {
        console.error('Error deleting task:', error);
        alert('Failed to delete task. Please try again.');
    }
}

// Event listeners
addForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const title = titleInput.value.trim();
    if (title) {
        addTask(title);
    }
});

// Initialize app
fetchTasks();
