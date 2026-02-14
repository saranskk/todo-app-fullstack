const API_URL = 'http://localhost:8082/api/tasks'; // adjust port if needed

// ===== Dark Mode Toggle =====
const darkModeToggle = document.getElementById('darkModeToggle');
const body = document.body;

// Check localStorage for saved preference
if (localStorage.getItem('darkMode') === 'enabled') {
    body.classList.add('dark-mode');
    darkModeToggle.textContent = '☀️ Light Mode';
}

darkModeToggle.addEventListener('click', () => {
    body.classList.toggle('dark-mode');
    if (body.classList.contains('dark-mode')) {
        localStorage.setItem('darkMode', 'enabled');
        darkModeToggle.textContent = '☀️ Light Mode';
    } else {
        localStorage.setItem('darkMode', 'disabled');
        darkModeToggle.textContent = '🌙 Dark Mode';
    }
});

// ===== Delete Confirmation Modal =====
const modal = document.getElementById('confirmModal');
const confirmYes = document.getElementById('confirmYes');
const confirmNo = document.getElementById('confirmNo');
let pendingDeleteId = null;

function showDeleteConfirmation(id) {
    pendingDeleteId = id;
    modal.style.display = 'flex';
}

confirmYes.addEventListener('click', () => {
    if (pendingDeleteId !== null) {
        deleteTask(pendingDeleteId);
        pendingDeleteId = null;
        modal.style.display = 'none';
    }
});

confirmNo.addEventListener('click', () => {
    pendingDeleteId = null;
    modal.style.display = 'none';
});

// Close modal if click outside
window.addEventListener('click', (e) => {
    if (e.target === modal) {
        pendingDeleteId = null;
        modal.style.display = 'none';
    }
});

// ===== Fetch and Display Tasks =====
async function loadTasks() {
    try {
        const response = await fetch(API_URL);
        if (!response.ok) throw new Error('Failed to fetch');
        const tasks = await response.json();
        const list = document.getElementById('taskList');
        list.innerHTML = '';
        
        tasks.forEach(task => {
            const li = document.createElement('li');
            li.className = `priority-${task.priority || 'MEDIUM'}`;
            
            // Checkbox
            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.checked = task.completed;
            checkbox.onchange = () => toggleTask(task.id, checkbox.checked, task.title, task.dueDate, task.priority);
            
            // Task title with tooltip
            const span = document.createElement('span');
            span.textContent = task.title;
            if (task.completed) {
                span.classList.add('completed');
            }
            
            // Build tooltip content
            let tooltipText = `Title: ${task.title}`;
            if (task.dueDate) tooltipText += `\nDue: ${new Date(task.dueDate).toLocaleDateString()}`;
            if (task.priority) tooltipText += `\nPriority: ${task.priority}`;
            span.setAttribute('data-tooltip', tooltipText);
            
            // Double-click to edit
            span.ondblclick = () => editTask(task.id, task.title, task.dueDate, task.priority);
            
            // Priority badge
            const prioritySpan = document.createElement('span');
            prioritySpan.className = 'priority-badge';
            prioritySpan.textContent = task.priority || 'MEDIUM';
            
            // Due date
            const dateSpan = document.createElement('span');
            dateSpan.className = 'due-date';
            if (task.dueDate) {
                const date = new Date(task.dueDate);
                dateSpan.textContent = date.toLocaleDateString();
                
                // Check if overdue
                const today = new Date();
                today.setHours(0,0,0,0);
                const dueDate = new Date(task.dueDate);
                if (!task.completed && dueDate < today) {
                    li.classList.add('overdue');
                }
            }
            
            // Delete button with confirmation
            const deleteBtn = document.createElement('button');
            deleteBtn.textContent = 'Delete';
            deleteBtn.onclick = () => showDeleteConfirmation(task.id);
            
            li.appendChild(checkbox);
            li.appendChild(span);
            li.appendChild(prioritySpan);
            li.appendChild(dateSpan);
            li.appendChild(deleteBtn);
            list.appendChild(li);
        });
    } catch (error) {
        console.error('Error loading tasks:', error);
    }
}

// Add new task
document.getElementById('addTaskForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = document.getElementById('taskInput');
    const prioritySelect = document.getElementById('prioritySelect');
    const dueDateInput = document.getElementById('dueDateInput');
    
    const task = { 
        title: input.value, 
        completed: false,
        priority: prioritySelect.value,
        dueDate: dueDateInput.value
    };

    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(task)
        });
        if (!response.ok) throw new Error('Failed to add');
        
        input.value = '';
        prioritySelect.value = '';
        dueDateInput.value = '';
        loadTasks();
    } catch (error) {
        console.error('Error adding task:', error);
    }
});

// Toggle task completion with animation
async function toggleTask(id, completed, title, dueDate, priority) {
    // Add animation class to parent li
    const taskElement = event.target.closest('li');
    if (completed) {
        taskElement.querySelector('span').classList.add('completed-task');
        setTimeout(() => {
            taskElement.querySelector('span').classList.remove('completed-task');
        }, 500);
    }
    
    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title, completed, dueDate, priority })
        });
        if (!response.ok) throw new Error('Failed to update');
        loadTasks();
    } catch (error) {
        console.error('Error updating task:', error);
    }
}

// Edit task function
function editTask(id, currentTitle, currentDueDate, currentPriority) {
    const newTitle = prompt('Edit task title:', currentTitle);
    if (newTitle && newTitle.trim() !== '' && newTitle !== currentTitle) {
        updateTask(id, newTitle.trim(), currentDueDate, currentPriority);
    }
}

async function updateTask(id, newTitle, dueDate, priority) {
    try {
        const getResponse = await fetch(`${API_URL}/${id}`);
        const task = await getResponse.json();
        
        const response = await fetch(`${API_URL}/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                title: newTitle, 
                completed: task.completed,
                dueDate: dueDate,
                priority: priority
            })
        });
        if (!response.ok) throw new Error('Failed to update');
        loadTasks();
    } catch (error) {
        console.error('Error updating task:', error);
    }
}

// Delete task (called after confirmation)
async function deleteTask(id) {
    try {
        const response = await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
        if (!response.ok) throw new Error('Failed to delete');
        loadTasks();
    } catch (error) {
        console.error('Error deleting task:', error);
    }
}

// Initial load
loadTasks();