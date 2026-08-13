const { prisma } = require('./db');
const { publish } = require('./brokerClient');

async function handleEvent(event) {
  const { topic, data } = event;

  if (topic === 'user.registered') {
    const existing = await prisma.todo.findFirst({
      where: { userId: data.userId, title: 'Welcome to Clearlist' },
    });
    if (existing) return;

    const todo = await prisma.todo.create({
      data: {
        title: 'Welcome to Clearlist',
        description: 'This task was created by an event after you registered.',
        userId: data.userId,
      },
    });
    await publish('todo.created', {
      todoId: todo.id,
      userId: data.userId,
      title: todo.title,
    });
    console.log(`[todo-service] welcome todo created for ${data.userId}`);
    return;
  }

  if (topic === 'user.deleted') {
    const result = await prisma.todo.deleteMany({ where: { userId: data.userId } });
    console.log(`[todo-service] removed ${result.count} todos for deleted user ${data.userId}`);
  }
}

module.exports = { handleEvent };
