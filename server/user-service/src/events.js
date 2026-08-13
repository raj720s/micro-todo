const { prisma } = require('./db');

async function handleEvent(event) {
  const { topic, data } = event;
  const userId = data.userId;
  if (!userId) return;

  if (topic === 'todo.created') {
    await prisma.user.update({
      where: { id: userId },
      data: { todoCount: { increment: 1 } },
    });
    console.log(`[user-service] todoCount +1 for ${userId}`);
    return;
  }

  if (topic === 'todo.deleted') {
    await prisma.user.update({
      where: { id: userId },
      data: {
        todoCount: { decrement: 1 },
        completedCount: data.wasCompleted ? { decrement: 1 } : undefined,
      },
    });
    console.log(`[user-service] todoCount -1 for ${userId}`);
    return;
  }

  if (topic === 'todo.completed') {
    await prisma.user.update({
      where: { id: userId },
      data: { completedCount: { increment: 1 } },
    });
    console.log(`[user-service] completedCount +1 for ${userId}`);
    return;
  }

  if (topic === 'todo.uncompleted') {
    await prisma.user.update({
      where: { id: userId },
      data: { completedCount: { decrement: 1 } },
    });
    console.log(`[user-service] completedCount -1 for ${userId}`);
  }
}

module.exports = { handleEvent };
