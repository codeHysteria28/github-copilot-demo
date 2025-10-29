import request from 'supertest';
import app from '../server.js';

describe('Task API Tests', () => {
    // Reset tasks before each test to ensure isolation
    let server;
    
    beforeEach((done) => {
        // Clear all tasks by getting current tasks and deleting them
        request(app)
            .get('/api/tasks')
            .then(response => {
                const deletePromises = response.body.map(task => 
                    request(app).delete(`/api/tasks/${task.id}`)
                );
                return Promise.all(deletePromises);
            })
            .then(() => done())
            .catch(done);
    });

    describe('GET /api/tasks', () => {
        it('should return an empty array initially', async () => {
            const response = await request(app).get('/api/tasks');
            
            expect(response.status).toBe(200);
            expect(response.body).toEqual([]);
        });

        it('should return all tasks after creating some', async () => {
            // Create a couple of tasks
            const task1 = await request(app)
                .post('/api/tasks')
                .send({ title: 'Task 1' });
            
            const task2 = await request(app)
                .post('/api/tasks')
                .send({ title: 'Task 2', done: true });
            
            const response = await request(app).get('/api/tasks');
            
            expect(response.status).toBe(200);
            expect(response.body).toHaveLength(2);
            expect(response.body[0]).toMatchObject({ id: task1.body.id, title: 'Task 1', done: false });
            expect(response.body[1]).toMatchObject({ id: task2.body.id, title: 'Task 2', done: true });
        });

        it('should return JSON content type', async () => {
            const response = await request(app).get('/api/tasks');
            
            expect(response.headers['content-type']).toMatch(/json/);
        });
    });

    describe('POST /api/tasks', () => {
        describe('Valid payloads', () => {
            it('should create a task with title only', async () => {
                const newTask = { title: 'Buy groceries' };
                const response = await request(app)
                    .post('/api/tasks')
                    .send(newTask);
                
                expect(response.status).toBe(201);
                expect(response.body).toMatchObject({
                    title: 'Buy groceries',
                    done: false
                });
                expect(response.body).toHaveProperty('id');
                expect(typeof response.body.id).toBe('number');
            });

            it('should create a task with title and done status', async () => {
                const newTask = { title: 'Complete project', done: true };
                const response = await request(app)
                    .post('/api/tasks')
                    .send(newTask);
                
                expect(response.status).toBe(201);
                expect(response.body).toMatchObject({
                    title: 'Complete project',
                    done: true
                });
            });

            it('should default done to false when not provided', async () => {
                const newTask = { title: 'Read book' };
                const response = await request(app)
                    .post('/api/tasks')
                    .send(newTask);
                
                expect(response.status).toBe(201);
                expect(response.body.done).toBe(false);
            });

            it('should accept done as false explicitly', async () => {
                const newTask = { title: 'Exercise', done: false };
                const response = await request(app)
                    .post('/api/tasks')
                    .send(newTask);
                
                expect(response.status).toBe(201);
                expect(response.body).toMatchObject({
                    title: 'Exercise',
                    done: false
                });
            });
        });

        describe('Invalid payloads', () => {
            it('should reject request with missing title', async () => {
                const response = await request(app)
                    .post('/api/tasks')
                    .send({ done: false });
                
                expect(response.status).toBe(400);
                expect(response.body).toHaveProperty('error');
            });

            it('should reject request with empty title', async () => {
                const response = await request(app)
                    .post('/api/tasks')
                    .send({ title: '' });
                
                expect(response.status).toBe(400);
                expect(response.body).toHaveProperty('error');
            });

            it('should reject request with invalid title type (number)', async () => {
                const response = await request(app)
                    .post('/api/tasks')
                    .send({ title: 123 });
                
                expect(response.status).toBe(400);
                expect(response.body).toHaveProperty('error');
            });

            it('should reject request with invalid title type (null)', async () => {
                const response = await request(app)
                    .post('/api/tasks')
                    .send({ title: null });
                
                expect(response.status).toBe(400);
                expect(response.body).toHaveProperty('error');
            });

            it('should reject request with invalid done type (string)', async () => {
                const response = await request(app)
                    .post('/api/tasks')
                    .send({ title: 'Valid task', done: 'yes' });
                
                expect(response.status).toBe(400);
                expect(response.body).toHaveProperty('error');
            });

            it('should reject request with invalid done type (number)', async () => {
                const response = await request(app)
                    .post('/api/tasks')
                    .send({ title: 'Valid task', done: 1 });
                
                expect(response.status).toBe(400);
                expect(response.body).toHaveProperty('error');
            });

            it('should reject empty request body', async () => {
                const response = await request(app)
                    .post('/api/tasks')
                    .send({});
                
                expect(response.status).toBe(400);
                expect(response.body).toHaveProperty('error');
            });

            it('should reject request with only whitespace title', async () => {
                const response = await request(app)
                    .post('/api/tasks')
                    .send({ title: '   ' });
                
                expect(response.status).toBe(400);
                expect(response.body).toHaveProperty('error');
            });
        });
    });

    describe('PATCH /api/tasks/:id', () => {
        describe('Valid requests', () => {
            it('should toggle done status from false to true', async () => {
                const createResponse = await request(app)
                    .post('/api/tasks')
                    .send({ title: 'Task to toggle', done: false });
                
                const taskId = createResponse.body.id;
                
                const response = await request(app)
                    .patch(`/api/tasks/${taskId}`)
                    .send();
                
                expect(response.status).toBe(200);
                expect(response.body).toMatchObject({
                    id: taskId,
                    title: 'Task to toggle',
                    done: true
                });
            });

            it('should toggle done status from true to false', async () => {
                const createResponse = await request(app)
                    .post('/api/tasks')
                    .send({ title: 'Completed task', done: true });
                
                const taskId = createResponse.body.id;
                
                const response = await request(app)
                    .patch(`/api/tasks/${taskId}`)
                    .send();
                
                expect(response.status).toBe(200);
                expect(response.body).toMatchObject({
                    id: taskId,
                    title: 'Completed task',
                    done: false
                });
            });
        });

        describe('Invalid requests', () => {
            it('should return 404 for non-existent task ID', async () => {
                const response = await request(app)
                    .patch('/api/tasks/999')
                    .send();
                
                expect(response.status).toBe(404);
                expect(response.body).toHaveProperty('error', 'Task not found');
            });

            it('should return 404 for invalid ID format (string)', async () => {
                const response = await request(app)
                    .patch('/api/tasks/abc')
                    .send();
                
                expect(response.status).toBe(404);
                expect(response.body).toHaveProperty('error', 'Task not found');
            });

            it('should return 404 for negative ID', async () => {
                const response = await request(app)
                    .patch('/api/tasks/-1')
                    .send();
                
                expect(response.status).toBe(404);
                expect(response.body).toHaveProperty('error', 'Task not found');
            });

            it('should return 404 for zero ID when no tasks exist', async () => {
                const response = await request(app)
                    .patch('/api/tasks/0')
                    .send();
                
                expect(response.status).toBe(404);
                expect(response.body).toHaveProperty('error', 'Task not found');
            });
        });
    });

    describe('PUT /api/tasks/:id', () => {
        describe('Valid requests', () => {
            it('should update task title', async () => {
                const createResponse = await request(app)
                    .post('/api/tasks')
                    .send({ title: 'Original title' });
                
                const taskId = createResponse.body.id;
                
                const response = await request(app)
                    .put(`/api/tasks/${taskId}`)
                    .send({ title: 'Updated title' });
                
                expect(response.status).toBe(200);
                expect(response.body).toMatchObject({
                    id: taskId,
                    title: 'Updated title',
                    done: false
                });
            });

            it('should update done status', async () => {
                const createResponse = await request(app)
                    .post('/api/tasks')
                    .send({ title: 'Task' });
                
                const taskId = createResponse.body.id;
                
                const response = await request(app)
                    .put(`/api/tasks/${taskId}`)
                    .send({ done: true });
                
                expect(response.status).toBe(200);
                expect(response.body).toMatchObject({
                    id: taskId,
                    title: 'Task',
                    done: true
                });
            });

            it('should update both title and done status', async () => {
                const createResponse = await request(app)
                    .post('/api/tasks')
                    .send({ title: 'Old task' });
                
                const taskId = createResponse.body.id;
                
                const response = await request(app)
                    .put(`/api/tasks/${taskId}`)
                    .send({ title: 'New task', done: true });
                
                expect(response.status).toBe(200);
                expect(response.body).toMatchObject({
                    id: taskId,
                    title: 'New task',
                    done: true
                });
            });
        });

        describe('Invalid requests', () => {
            it('should return 404 for non-existent task ID', async () => {
                const response = await request(app)
                    .put('/api/tasks/999')
                    .send({ title: 'Updated' });
                
                expect(response.status).toBe(404);
                expect(response.body).toHaveProperty('error', 'Task not found');
            });

            it('should reject empty title', async () => {
                const createResponse = await request(app)
                    .post('/api/tasks')
                    .send({ title: 'Task' });
                
                const taskId = createResponse.body.id;
                
                const response = await request(app)
                    .put(`/api/tasks/${taskId}`)
                    .send({ title: '' });
                
                expect(response.status).toBe(400);
                expect(response.body).toHaveProperty('error');
            });

            it('should reject whitespace-only title', async () => {
                const createResponse = await request(app)
                    .post('/api/tasks')
                    .send({ title: 'Task' });
                
                const taskId = createResponse.body.id;
                
                const response = await request(app)
                    .put(`/api/tasks/${taskId}`)
                    .send({ title: '   ' });
                
                expect(response.status).toBe(400);
                expect(response.body).toHaveProperty('error');
            });

            it('should reject invalid done type', async () => {
                const createResponse = await request(app)
                    .post('/api/tasks')
                    .send({ title: 'Task' });
                
                const taskId = createResponse.body.id;
                
                const response = await request(app)
                    .put(`/api/tasks/${taskId}`)
                    .send({ title: 'Valid', done: 'yes' });
                
                expect(response.status).toBe(400);
                expect(response.body).toHaveProperty('error');
            });
        });
    });

    describe('DELETE /api/tasks/:id', () => {
        describe('Valid requests', () => {
            it('should delete an existing task', async () => {
                const createResponse = await request(app)
                    .post('/api/tasks')
                    .send({ title: 'Task to delete' });
                
                const taskId = createResponse.body.id;
                
                const response = await request(app)
                    .delete(`/api/tasks/${taskId}`)
                    .send();
                
                expect(response.status).toBe(204);
                expect(response.body).toEqual({});
                
                // Verify task is actually deleted
                const getResponse = await request(app).get('/api/tasks');
                const deletedTask = getResponse.body.find(t => t.id === taskId);
                expect(deletedTask).toBeUndefined();
            });

            it('should return 204 with no content', async () => {
                const createResponse = await request(app)
                    .post('/api/tasks')
                    .send({ title: 'Another task' });
                
                const response = await request(app)
                    .delete(`/api/tasks/${createResponse.body.id}`)
                    .send();
                
                expect(response.status).toBe(204);
                expect(response.text).toBe('');
            });
        });

        describe('Invalid requests', () => {
            it('should return 404 for non-existent task ID', async () => {
                const response = await request(app)
                    .delete('/api/tasks/999')
                    .send();
                
                expect(response.status).toBe(404);
                expect(response.body).toHaveProperty('error', 'Task not found');
            });

            it('should return 404 for invalid ID format (string)', async () => {
                const response = await request(app)
                    .delete('/api/tasks/invalid')
                    .send();
                
                expect(response.status).toBe(404);
                expect(response.body).toHaveProperty('error', 'Task not found');
            });

            it('should return 404 for negative ID', async () => {
                const response = await request(app)
                    .delete('/api/tasks/-5')
                    .send();
                
                expect(response.status).toBe(404);
                expect(response.body).toHaveProperty('error', 'Task not found');
            });
        });
    });

    describe('Integration tests', () => {
        it('should handle complete CRUD workflow', async () => {
            // Create
            const createResponse = await request(app)
                .post('/api/tasks')
                .send({ title: 'Integration test task' });
            
            expect(createResponse.status).toBe(201);
            expect(createResponse.body).toHaveProperty('id');
            const taskId = createResponse.body.id;
            
            // Read
            const readResponse = await request(app).get('/api/tasks');
            expect(readResponse.status).toBe(200);
            expect(readResponse.body.length).toBeGreaterThan(0);
            expect(readResponse.body.find(t => t.id === taskId)).toBeDefined();
            
            // Update (PATCH)
            const patchResponse = await request(app)
                .patch(`/api/tasks/${taskId}`)
                .send();
            expect(patchResponse.status).toBe(200);
            expect(patchResponse.body.done).toBe(true);
            
            // Delete
            const deleteResponse = await request(app)
                .delete(`/api/tasks/${taskId}`)
                .send();
            expect(deleteResponse.status).toBe(204);
            
            // Verify deletion
            const verifyResponse = await request(app).get('/api/tasks');
            expect(verifyResponse.body.find(t => t.id === taskId)).toBeUndefined();
        });

        it('should handle multiple task creation', async () => {
            const tasks = [
                { title: 'Task 1' },
                { title: 'Task 2' },
                { title: 'Task 3' }
            ];
            
            for (const task of tasks) {
                const response = await request(app)
                    .post('/api/tasks')
                    .send(task);
                expect(response.status).toBe(201);
            }
            
            const getResponse = await request(app).get('/api/tasks');
            expect(getResponse.body.length).toBeGreaterThanOrEqual(3);
        });
    });

    describe('Edge cases', () => {
        it('should handle very long task titles', async () => {
            const longTitle = 'A'.repeat(1000);
            const response = await request(app)
                .post('/api/tasks')
                .send({ title: longTitle });
            
            expect(response.status).toBe(201);
            expect(response.body.title).toBe(longTitle);
        });

        it('should handle special characters in title', async () => {
            const specialTitle = '!@#$%^&*()_+-={}[]|:;"<>?,./';
            const response = await request(app)
                .post('/api/tasks')
                .send({ title: specialTitle });
            
            expect(response.status).toBe(201);
            expect(response.body.title).toBe(specialTitle);
        });

        it('should handle Unicode characters in title', async () => {
            const unicodeTitle = '你好世界 🌍 مرحبا';
            const response = await request(app)
                .post('/api/tasks')
                .send({ title: unicodeTitle });
            
            expect(response.status).toBe(201);
            expect(response.body.title).toBe(unicodeTitle);
        });

        it('should reject malformed JSON', async () => {
            const response = await request(app)
                .post('/api/tasks')
                .set('Content-Type', 'application/json')
                .send('{"title": invalid json}');
            
            expect(response.status).toBe(400);
        });
    });
});
