// build a minimal Express API for "tasks" with in-memory storage
import express from 'express';
import bodyParser from 'body-parser';
import { z } from 'zod';

const app = express();
const port = 3000;
app.use(bodyParser.json());

// Serve static files from public directory
app.use(express.static('public'));

// GET /api/tasks -> list / Retrieve all tasks
let tasks = [];
let nextId = 1;

app.get('/api/tasks', (req, res) => {
    res.json(tasks);
});

// POST /api/tasls -> {title: string, done?: boolena} validate with zod
const taskSchema = z.object({
    title: z.string().min(1).trim().min(1, 'Title cannot be empty or only whitespace'),
    done: z.boolean().optional().default(false),
});

app.post('/api/tasks', (req, res) => {
    try {
        const task = taskSchema.parse(req.body);
        const newTask = { id: nextId++, ...task };
        tasks.push(newTask);
        res.status(201).json(newTask);
    } catch (e) {
        if (e instanceof z.ZodError) {
            return res.status(400).json({ error: e.issues });
        }
        res.status(400).json({ error: 'Validation failed' });
    }
});

// PATCH /api/tasks/:id -> toggle done
app.patch('/api/tasks/:id', (req, res) => {
    const id = parseInt(req.params.id, 10);
    const task = tasks.find(t => t.id === id);
    if (!task) {
        return res.status(404).json({ error: 'Task not found' });
    }
    task.done = !task.done;
    res.json(task);
});

// PUT /api/tasks/:id -> update task title
app.put('/api/tasks/:id', (req, res) => {
    const id = parseInt(req.params.id, 10);
    const task = tasks.find(t => t.id === id);
    if (!task) {
        return res.status(404).json({ error: 'Task not found' });
    }
    
    try {
        const updateSchema = z.object({
            title: z.string().min(1).trim().min(1, 'Title cannot be empty or only whitespace').optional(),
            done: z.boolean().optional(),
        }).refine(data => data.title !== undefined || data.done !== undefined, {
            message: 'At least one field (title or done) must be provided'
        });
        
        const updates = updateSchema.parse(req.body);
        
        if (updates.title !== undefined) {
            task.title = updates.title;
        }
        if (updates.done !== undefined) {
            task.done = updates.done;
        }
        
        res.json(task);
    } catch (e) {
        if (e instanceof z.ZodError) {
            return res.status(400).json({ error: e.issues });
        }
        res.status(400).json({ error: 'Validation failed' });
    }
});

// DELETE /api/tasks/:id -> delete task
app.delete('/api/tasks/:id', (req, res) => {
    const id = parseInt(req.params.id, 10);
    const initialLength = tasks.length;
    tasks = tasks.filter(t => t.id !== id);
    
    if (tasks.length === initialLength) {
        return res.status(404).json({ error: 'Task not found' });
    }
    
    res.status(204).end();
});

// Only listen if not in test environment
if (process.env.NODE_ENV !== 'test') {
    app.listen(port, () => {
        console.log(`Task API listening at http://localhost:${port}`);
    });
}

export default app;