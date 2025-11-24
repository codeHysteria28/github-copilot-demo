import request from 'supertest';
import { app, resetTasks } from '../server.js';

// Reset tasks before each test
beforeEach(() => {
    resetTasks();
});

describe('Tasks API Tests', () => {
    
    describe('GET /api/tasks', () => {
        test('should return empty array when no tasks exist', async () => {
            const response = await request(app)
                .get('/api/tasks')
                .expect(200);
            
            expect(response.body).toEqual([]);
        });

        test('should return all tasks when tasks exist', async () => {
            // Create tasks via API
            await request(app).post('/api/tasks').send({ title: 'Task 1', done: false });
            await request(app).post('/api/tasks').send({ title: 'Task 2', done: true });
            
            const response = await request(app)
                .get('/api/tasks')
                .expect(200);
            
            expect(response.body).toHaveLength(2);
            expect(response.body[0]).toMatchObject({ id: 1, title: 'Task 1', done: false });
            expect(response.body[1]).toMatchObject({ id: 2, title: 'Task 2', done: true });
        });
    });

    describe('POST /api/tasks', () => {
        test('should create a new task with valid payload', async () => {
            const newTask = { title: 'Buy groceries' };
            
            const response = await request(app)
                .post('/api/tasks')
                .send(newTask)
                .expect(201);
            
            expect(response.body).toMatchObject({
                id: 1,
                title: 'Buy groceries',
                done: false
            });
        });

        test('should create task with done=true when provided', async () => {
            const newTask = { title: 'Complete assignment', done: true };
            
            const response = await request(app)
                .post('/api/tasks')
                .send(newTask)
                .expect(201);
            
            expect(response.body).toMatchObject({
                id: 1,
                title: 'Complete assignment',
                done: true
            });
        });

        test('should auto-increment task IDs', async () => {
            await request(app)
                .post('/api/tasks')
                .send({ title: 'First task' })
                .expect(201);
            
            const response = await request(app)
                .post('/api/tasks')
                .send({ title: 'Second task' })
                .expect(201);
            
            expect(response.body.id).toBe(2);
        });

        test('should return 400 when title is missing', async () => {
            const response = await request(app)
                .post('/api/tasks')
                .send({});
            
            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
            expect(Array.isArray(response.body.error)).toBe(true);
        });

        test('should return 400 when title is empty string', async () => {
            const response = await request(app)
                .post('/api/tasks')
                .send({ title: '' })
                .expect(400);
            
            expect(response.body).toHaveProperty('error');
        });

        test('should return 400 when title is not a string', async () => {
            const response = await request(app)
                .post('/api/tasks')
                .send({ title: 123 })
                .expect(400);
            
            expect(response.body).toHaveProperty('error');
        });

        test('should return 400 when done is not a boolean', async () => {
            const response = await request(app)
                .post('/api/tasks')
                .send({ title: 'Valid title', done: 'not-a-boolean' })
                .expect(400);
            
            expect(response.body).toHaveProperty('error');
        });

        test('should return 400 with invalid JSON payload', async () => {
            const response = await request(app)
                .post('/api/tasks')
                .set('Content-Type', 'application/json')
                .send('invalid json')
                .expect(400);
        });

        test('should handle extra unknown fields', async () => {
            const response = await request(app)
                .post('/api/tasks')
                .send({ title: 'Valid title', unknownField: 'value' })
                .expect(201);
            
            expect(response.body).toMatchObject({
                title: 'Valid title',
                done: false
            });
        });
    });

    describe('PATCH /api/tasks/:id', () => {
        test('should update task title', async () => {
            await request(app).post('/api/tasks').send({ title: 'Original title', done: false });
            
            const response = await request(app)
                .patch('/api/tasks/1')
                .send({ title: 'Updated title' })
                .expect(200);
            
            expect(response.body).toMatchObject({
                id: 1,
                title: 'Updated title',
                done: false
            });
        });

        test('should toggle task done status', async () => {
            await request(app).post('/api/tasks').send({ title: 'Task', done: false });
            
            const response = await request(app)
                .patch('/api/tasks/1')
                .send({ done: true })
                .expect(200);
            
            expect(response.body).toMatchObject({
                id: 1,
                done: true
            });
        });

        test('should update both title and done status', async () => {
            await request(app).post('/api/tasks').send({ title: 'Original', done: false });
            
            const response = await request(app)
                .patch('/api/tasks/1')
                .send({ title: 'Updated', done: true })
                .expect(200);
            
            expect(response.body).toMatchObject({
                id: 1,
                title: 'Updated',
                done: true
            });
        });

        test('should return 404 when task does not exist', async () => {
            const response = await request(app)
                .patch('/api/tasks/999')
                .send({ title: 'Updated' })
                .expect(404);
            
            expect(response.body).toHaveProperty('error', 'Task not found');
        });

        test('should return 400 when title is empty string', async () => {
            await request(app).post('/api/tasks').send({ title: 'Original', done: false });
            
            const response = await request(app)
                .patch('/api/tasks/1')
                .send({ title: '' })
                .expect(400);
            
            expect(response.body).toHaveProperty('error');
        });

        test('should return 400 when title is not a string', async () => {
            await request(app).post('/api/tasks').send({ title: 'Original', done: false });
            
            const response = await request(app)
                .patch('/api/tasks/1')
                .send({ title: 123 })
                .expect(400);
            
            expect(response.body).toHaveProperty('error');
        });

        test('should return 400 when done is not a boolean', async () => {
            await request(app).post('/api/tasks').send({ title: 'Task', done: false });
            
            const response = await request(app)
                .patch('/api/tasks/1')
                .send({ done: 'not-boolean' })
                .expect(400);
            
            expect(response.body).toHaveProperty('error');
        });

        test('should handle empty payload (no updates)', async () => {
            await request(app).post('/api/tasks').send({ title: 'Original', done: false });
            
            const response = await request(app)
                .patch('/api/tasks/1')
                .send({})
                .expect(200);
            
            expect(response.body).toMatchObject({
                id: 1,
                title: 'Original',
                done: false
            });
        });

        test('should return 400 with invalid JSON payload', async () => {
            await request(app).post('/api/tasks').send({ title: 'Task', done: false });
            
            const response = await request(app)
                .patch('/api/tasks/1')
                .set('Content-Type', 'application/json')
                .send('invalid json')
                .expect(400);
        });
    });

    describe('DELETE /api/tasks/:id', () => {
        test('should delete an existing task', async () => {
            await request(app).post('/api/tasks').send({ title: 'Task to delete', done: false });
            
            await request(app)
                .delete('/api/tasks/1')
                .expect(204);
            
            // Verify deletion by trying to fetch all tasks
            const response = await request(app).get('/api/tasks');
            expect(response.body).toHaveLength(0);
        });

        test('should return 404 when task does not exist', async () => {
            const response = await request(app)
                .delete('/api/tasks/999')
                .expect(404);
            
            expect(response.body).toHaveProperty('error', 'Task not found');
        });

        test('should only delete the specified task', async () => {
            await request(app).post('/api/tasks').send({ title: 'Task 1', done: false });
            await request(app).post('/api/tasks').send({ title: 'Task 2', done: false });
            await request(app).post('/api/tasks').send({ title: 'Task 3', done: false });
            
            await request(app)
                .delete('/api/tasks/2')
                .expect(204);
            
            // Verify remaining tasks via API
            const response = await request(app).get('/api/tasks');
            expect(response.body).toHaveLength(2);
            expect(response.body.find(t => t.id === 2)).toBeUndefined();
            expect(response.body.find(t => t.id === 1)).toBeDefined();
            expect(response.body.find(t => t.id === 3)).toBeDefined();
        });

        test('should handle deleting with invalid ID format gracefully', async () => {
            const response = await request(app)
                .delete('/api/tasks/abc')
                .expect(404);
            
            expect(response.body).toHaveProperty('error', 'Task not found');
        });

        test('should return 404 when deleting already deleted task', async () => {
            await request(app).post('/api/tasks').send({ title: 'Task', done: false });
            
            await request(app)
                .delete('/api/tasks/1')
                .expect(204);
            
            const response = await request(app)
                .delete('/api/tasks/1')
                .expect(404);
            
            expect(response.body).toHaveProperty('error', 'Task not found');
        });
    });

    describe('Integration Tests', () => {
        test('should create, update, and delete a task in sequence', async () => {
            // Create
            const createResponse = await request(app)
                .post('/api/tasks')
                .send({ title: 'New task' })
                .expect(201);
            
            const taskId = createResponse.body.id;
            
            // Update
            const updateResponse = await request(app)
                .patch(`/api/tasks/${taskId}`)
                .send({ done: true })
                .expect(200);
            
            expect(updateResponse.body.done).toBe(true);
            
            // Delete
            await request(app)
                .delete(`/api/tasks/${taskId}`)
                .expect(204);
            
            // Verify deletion
            await request(app)
                .delete(`/api/tasks/${taskId}`)
                .expect(404);
        });

        test('should handle multiple tasks correctly', async () => {
            // Create multiple tasks
            await request(app).post('/api/tasks').send({ title: 'Task 1' }).expect(201);
            await request(app).post('/api/tasks').send({ title: 'Task 2' }).expect(201);
            await request(app).post('/api/tasks').send({ title: 'Task 3' }).expect(201);
            
            // Get all tasks
            const response = await request(app)
                .get('/api/tasks')
                .expect(200);
            
            expect(response.body).toHaveLength(3);
        });
    });
});
