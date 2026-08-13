const express = require('express');
const { prisma } = require('./db');
const { authRequired } = require('./auth');
const { publish } = require('./brokerClient');

const router = express.Router();

router.get('/', authRequired, async (req, res) => {
  const todos = await prisma.todo.findMany({
    where: { userId: req.user.id },
    orderBy: { createdAt: 'desc' },
  });
  res.json(todos);
});

router.post('/', authRequired, async (req, res) => {
  const { title, description = '' } = req.body || {};
  if (!title || !String(title).trim()) {
    return res.status(400).json({ error: 'Title is required' });
  }

  const todo = await prisma.todo.create({
    data: {
      title: String(title).trim(),
      description: String(description || ''),
      userId: req.user.id,
    },
  });

  await publish('todo.created', {
    todoId: todo.id,
    userId: req.user.id,
    title: todo.title,
  });

  res.status(201).json(todo);
});

router.put('/:id', authRequired, async (req, res) => {
  const existing = await prisma.todo.findFirst({
    where: { id: req.params.id, userId: req.user.id },
  });
  if (!existing) return res.status(404).json({ error: 'Todo not found' });

  const todo = await prisma.todo.update({
    where: { id: existing.id },
    data: {
      title: req.body.title ?? existing.title,
      description: req.body.description ?? existing.description,
      completed:
        typeof req.body.completed === 'boolean' ? req.body.completed : existing.completed,
    },
  });

  if (todo.completed !== existing.completed) {
    await publish(todo.completed ? 'todo.completed' : 'todo.uncompleted', {
      todoId: todo.id,
      userId: req.user.id,
    });
  } else {
    await publish('todo.updated', { todoId: todo.id, userId: req.user.id });
  }

  res.json(todo);
});

router.delete('/:id', authRequired, async (req, res) => {
  const existing = await prisma.todo.findFirst({
    where: { id: req.params.id, userId: req.user.id },
  });
  if (!existing) return res.status(404).json({ error: 'Todo not found' });

  await prisma.todo.delete({ where: { id: existing.id } });
  await publish('todo.deleted', {
    todoId: existing.id,
    userId: req.user.id,
    wasCompleted: existing.completed,
  });

  res.status(204).end();
});

module.exports = router;
