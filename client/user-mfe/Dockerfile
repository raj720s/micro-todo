FROM node:22-bookworm-slim
WORKDIR /repo
COPY shared ./shared
COPY todo-mfe ./todo-mfe
WORKDIR /repo/todo-mfe
RUN npm ci && npm run build
EXPOSE 5175
CMD ["npm", "run", "preview", "--", "--host", "0.0.0.0", "--port", "5175"]     