FROM node:24-alpine

WORKDIR /app
COPY . .

EXPOSE 4242
CMD ["node", "src/cli.ts", "serve", "--port", "4242"]
