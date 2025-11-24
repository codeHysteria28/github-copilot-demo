// Build a minimal Express APi for "tasks" with in-memory storage
import express from 'express';
import { z } from 'zod';

const app = express();
app.use(express.json());
app.use(express.static('public'));

let tasks = [];
let currentId = 1;

// GET /api/tasks - list all tasks
app.get('/api/tasks', (req, res) => {
    res.json(tasks);
});

// POST /api/tasks -> create a new task {title: string, done?: boolean} validate with zod
const taskSchema = z.object({
    title: z.string().min(1),
    done: z.boolean().optional().default(false),
});

app.post('/api/tasks', (req, res) => {
    const parseResult = taskSchema.safeParse(req.body);
    if (!parseResult.success) {
        // In Zod v4, the error format changed - use .format() or access issues directly
        return res.status(400).json({ error: parseResult.error.issues });
    }

    const newTask = { id: currentId++, ...parseResult.data };
    tasks.push(newTask);
    res.status(201).json(newTask);
});

// PATCH /api/tasks/:id -> update a task or toggle done
app.patch('/api/tasks/:id', (req, res) => {
    const taskId = parseInt(req.params.id, 10);
    const taskIndex = tasks.findIndex(t => t.id === taskId);
    if (taskIndex === -1) {
        return res.status(404).json({ error: 'Task not found' });
    }

    const updateSchema = z.object({
        title: z.string().min(1).optional(),
        done: z.boolean().optional(),
    });

    const parseResult = updateSchema.safeParse(req.body);
    if (!parseResult.success) {
        return res.status(400).json({ error: parseResult.error.issues });
    }

    tasks[taskIndex] = { ...tasks[taskIndex], ...parseResult.data };
    res.json(tasks[taskIndex]);
});

// Delete /api/tasks/:id -> delete a task
app.delete('/api/tasks/:id', (req, res) => {
    const taskId = parseInt(req.params.id, 10);
    const taskIndex = tasks.findIndex(t => t.id === taskId);
    if (taskIndex === -1) {
        return res.status(404).json({ error: 'Task not found' });
    }
    tasks.splice(taskIndex, 1);
    res.status(204).send();
});

// Export app for testing, and export functions to reset state
export { app };
export const resetTasks = () => { 
    tasks = []; 
    currentId = 1; 
};

// Only start server if run directly (not imported in tests)
if (process.argv[1] && import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}`
) {
    const PORT = process.env.PORT || 3000;
    app.listen(PORT, () => {
        console.log(`Server is running on port ${PORT}`);
    });
}