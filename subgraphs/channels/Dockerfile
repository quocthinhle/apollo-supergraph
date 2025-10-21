FROM node:16-alpine

WORKDIR /usr/src/app

COPY package.json .

RUN npm install

COPY channel.js .
COPY channels.graphql .

CMD [ "node", "channel.js" ]
