const API_URL = '/api/todos';

// State
let todos = [];
let currentFilter = { type: 'all', value: null };

// DOM Elements
const taskList = document.getElementById('task-list');
const statTotal = document.getElementById('stat-total');
const statPending = document.getElementById('stat-pending');
const statCompleted = document.getElementById('stat-completed');
const categoryList = document.getElementById('category-list');
const currentViewTitle = document.getElementById('current-view-title');
const searchInput = document.getElementById('search-input');

// Modal Elements
const modal = document.getElementById('task-modal');
const taskForm = document.getElementById('task-form');
const addBtn = document.getElementById('add-btn');
const closeModal = document.getElementById('close-modal');
const cancelBtn = document.getElementById('cancel-btn');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    fetchTodos();
    fetchStats();
    fetchCategories();
    setupEventListeners();
});

// Setup Event Listeners
function setupEventListeners() {
    // Modal controls
    addBtn.addEventListener('click', () => openModal());
    closeModal.addEventListener('click', () => closeModalHandler());
    cancelBtn.addEventListener('click', () => closeModalHandler());
    
    // Form submit
    taskForm.addEventListener('submit', handleFormSubmit);
    
    // Sidebar filters
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const button = e.currentTarget;
            document.querySelectorAll('.filter-btn, .category-btn').forEach(b => b.classList.remove('active'));
            button.classList.add('active');
            
            const filterType = button.dataset.filter;
            const filterValue = button.dataset.value;
            
            currentViewTitle.textContent = button.textContent.trim();
            setFilter(filterType, filterValue);
        });
    });

    // Search
    searchInput.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase();
        renderTodos(todos.filter(todo => 
            todo.title.toLowerCase().includes(query) || 
            (todo.description && todo.description.toLowerCase().includes(query))
        ));
    });
}

// API Calls
async function fetchTodos() {
    try {
        let url = API_URL;
        if (currentFilter.type === 'priority') {
            url += `?priority=${currentFilter.value}`;
        } else if (currentFilter.type === 'completed') {
            url += `?completed=${currentFilter.value}`;
        } else if (currentFilter.type === 'pending') {
            url += `?completed=false`;
        } else if (currentFilter.type === 'category') {
            url += `?category=${currentFilter.value}`;
        }
        
        const response = await fetch(url);
        todos = await response.json();
        renderTodos(todos);
    } catch (error) {
        console.error('Error fetching todos:', error);
        taskList.innerHTML = `<p style="color: red; padding: 2rem; text-align: center;">Failed to load tasks. Ensure backend is running.</p>`;
    }
}

async function fetchStats() {
    try {
        const response = await fetch(`${API_URL}/stats`);
        const stats = await response.json();
        statTotal.textContent = stats.total;
        statPending.textContent = stats.pending;
        statCompleted.textContent = stats.completed;
    } catch (error) {
        console.error('Error fetching stats:', error);
    }
}

async function fetchCategories() {
    try {
        const response = await fetch(`${API_URL}/categories`);
        const categories = await response.json();
        renderCategories(categories);
    } catch (error) {
        console.error('Error fetching categories:', error);
    }
}

async function createTodo(data) {
    try {
        await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        refreshAll();
    } catch (error) {
        console.error('Error creating todo:', error);
    }
}

async function updateTodo(id, data) {
    try {
        await fetch(`${API_URL}/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        refreshAll();
    } catch (error) {
        console.error('Error updating todo:', error);
    }
}

async function toggleTodoStatus(id) {
    try {
        await fetch(`${API_URL}/${id}/toggle`, { method: 'PATCH' });
        refreshAll();
    } catch (error) {
        console.error('Error toggling todo:', error);
    }
}

async function deleteTodo(id) {
    if (!confirm('Are you sure you want to delete this task?')) return;
    try {
        await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
        refreshAll();
    } catch (error) {
        console.error('Error deleting todo:', error);
    }
}

// UI Functions
function refreshAll() {
    fetchTodos();
    fetchStats();
    fetchCategories();
    closeModalHandler();
}

function setFilter(type, value) {
    currentFilter = { type, value };
    fetchTodos();
}

function renderTodos(todosToRender) {
    if (todosToRender.length === 0) {
        taskList.innerHTML = `
            <div class="glass-panel" style="padding: 3rem; text-align: center; border-radius: 12px; color: var(--text-muted);">
                <div style="font-size: 3rem; margin-bottom: 1rem;">📭</div>
                <p>No tasks found in this view.</p>
            </div>`;
        return;
    }

    taskList.innerHTML = todosToRender.map(todo => `
        <div class="task-card glass-panel ${todo.completed ? 'completed' : ''}">
            <div class="checkbox-wrapper" onclick="toggleTodoStatus(${todo.id})">
                <div class="custom-checkbox"></div>
            </div>
            
            <div class="task-content">
                <div class="task-title-row">
                    <h3 class="task-title">${escapeHtml(todo.title)}</h3>
                    <span class="priority-badge priority-${todo.priority}">${todo.priority}</span>
                </div>
                
                ${todo.description ? `<p class="task-desc">${escapeHtml(todo.description)}</p>` : ''}
                
                <div class="task-meta">
                    ${todo.dueDate ? `
                        <div class="meta-item">
                            <span>📅</span> ${new Date(todo.dueDate).toLocaleDateString()}
                        </div>
                    ` : ''}
                    ${todo.category ? `
                        <div class="meta-item">
                            <span>🏷️</span> ${escapeHtml(todo.category)}
                        </div>
                    ` : ''}
                </div>
            </div>
            
            <div class="task-actions">
                <button class="action-btn" onclick="editTodo(${todo.id})" title="Edit">
                    ✏️
                </button>
                <button class="action-btn btn-delete" onclick="deleteTodo(${todo.id})" title="Delete">
                    🗑️
                </button>
            </div>
        </div>
    `).join('');
}

function renderCategories(categories) {
    if (categories.length === 0) {
        categoryList.innerHTML = '<p style="color: var(--text-muted); font-size: 0.9rem; padding: 0 1rem;">No categories yet</p>';
        return;
    }

    categoryList.innerHTML = categories.map(cat => `
        <button class="category-btn" data-category="${cat}">
            <span style="color: var(--primary);">#</span> ${escapeHtml(cat)}
        </button>
    `).join('');

    // Add event listeners to new category buttons
    document.querySelectorAll('.category-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const button = e.currentTarget;
            document.querySelectorAll('.filter-btn, .category-btn').forEach(b => b.classList.remove('active'));
            button.classList.add('active');
            
            const categoryName = button.dataset.category;
            currentViewTitle.textContent = `Category: ${categoryName}`;
            setFilter('category', categoryName);
        });
    });
}

// Form & Modal Handlers
function handleFormSubmit(e) {
    e.preventDefault();
    
    const id = document.getElementById('task-id').value;
    const taskData = {
        title: document.getElementById('task-title').value,
        description: document.getElementById('task-desc').value,
        priority: document.getElementById('task-priority').value,
        category: document.getElementById('task-category').value,
        dueDate: document.getElementById('task-due').value || null
    };

    if (id) {
        updateTodo(id, taskData);
    } else {
        createTodo(taskData);
    }
}

window.editTodo = function(id) {
    const todo = todos.find(t => t.id === id);
    if (!todo) return;
    
    document.getElementById('modal-title').textContent = 'Edit Task';
    document.getElementById('task-id').value = todo.id;
    document.getElementById('task-title').value = todo.title;
    document.getElementById('task-desc').value = todo.description || '';
    document.getElementById('task-priority').value = todo.priority;
    document.getElementById('task-category').value = todo.category || '';
    document.getElementById('task-due').value = todo.dueDate || '';
    
    modal.classList.add('active');
}

function openModal() {
    document.getElementById('modal-title').textContent = 'Create New Task';
    taskForm.reset();
    document.getElementById('task-id').value = '';
    modal.classList.add('active');
}

function closeModalHandler() {
    modal.classList.remove('active');
}

// Utility
function escapeHtml(unsafe) {
    if (!unsafe) return '';
    return unsafe
         .replace(/&/g, "&amp;")
         .replace(/</g, "&lt;")
         .replace(/>/g, "&gt;")
         .replace(/"/g, "&quot;")
         .replace(/'/g, "&#039;");
}
