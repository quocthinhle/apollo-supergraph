// Open Telemetry (optional)
const { ApolloOpenTelemetry } = require('supergraph-demo-opentelemetry');

if (process.env.APOLLO_OTEL_EXPORTER_TYPE) {
  new ApolloOpenTelemetry({
    type: 'subgraph',
    name: 'channels',
    exporter: {
      type: process.env.APOLLO_OTEL_EXPORTER_TYPE, // console, zipkin, collector
      host: process.env.APOLLO_OTEL_EXPORTER_HOST,
      port: process.env.APOLLO_OTEL_EXPORTER_PORT,
    }
  }).setupInstrumentation();
}

const { ApolloServer, gql } = require('apollo-server');
const { buildSubgraphSchema } = require('@apollo/subgraph');
const { readFileSync } = require('fs');

const port = process.env.APOLLO_PORT || 4000;

// Mock data
const channels = [
  {
    id: 'vtv1',
    title: 'VTV1',
    number: 1,
    isVip: true,
    canCatchUp: true,
    canStartOver: true,
    isFavorite: true,
    errorCode: null
  },
  {
    id: 'vtv3',
    title: 'VTV3',
    number: 3,
    isVip: false,
    canCatchUp: true,
    canStartOver: true,
    isFavorite: true,
    errorCode: null
  },
  {
    id: 'hbo',
    title: 'HBO',
    number: 20,
    isVip: true,
    canCatchUp: true,
    canStartOver: true,
    isFavorite: false,
    errorCode: null
  }
];

const programmes = [
  {
    id: 'prog1',
    channelId: 'vtv1',
    startTime: '2024-03-20T10:00:00Z',
    stopTime: '2024-03-20T11:00:00Z',
    title: 'Morning News',
    notificationOn: false
  },
  {
    id: 'prog2',
    channelId: 'vtv3',
    startTime: '2024-03-20T20:00:00Z',
    stopTime: '2024-03-20T22:00:00Z',
    title: 'Evening Movie',
    notificationOn: true
  }
];

const channelCategories = ['News', 'Entertainment', 'Sports', 'Movies'];

const typeDefs = gql(readFileSync('./channels.graphql', { encoding: 'utf-8' }));

const resolvers = {
  Query: {
    channel: (_, { channelID }) => {
      console.log('Query channel with channelID', channelID);
      return channels.find(c => c.id === channelID);
    },
    defaultChannel: () => channels[0],
    programmesSchedule: (_, { channelID, startTime, stopTime }) => {
      return programmes.filter(p => p.channelId === channelID);
    },
    channelCategories: () => channelCategories,
    channels: (_, { channelCategory, pageSize = 10, cursor }) => {
      const filteredChannels = channels.slice(0, pageSize);
      return {
        channels: filteredChannels,
        nextCursor: filteredChannels.length === pageSize ? 'next-page' : null
      };
    },
    favoriteChannels: (_, { pageSize = 10, cursor }) => {
      const favoriteChannels = channels.filter(c => c.isFavorite);
      return {
        channels: favoriteChannels.slice(0, pageSize),
        nextCursor: null
      };
    },
    mostPopularChannels: (_, { pageSize = 10, cursor }) => {
      return {
        channels: channels.slice(0, pageSize),
        nextCursor: null
      };
    },
    recommendChannels: (_, { category, pageSize = 10, cursor, watchedChannels }) => {
      return {
        channels: channels.slice(0, pageSize),
        nextCursor: null
      };
    }
  },
  Mutation: {
    loveChannels: (_, { channelIDs }) => true,
    unloveChannels: (_, { channelIDs }) => true,
    setNotification: (_, { programmeID, on }) => true,
    recordChannelWatchSession: (_, { id, watchDuration }) => true,
    recordStartWatchingChannel: (_, { id, deviceID }) => true
  },
  Channel: {
    programmes: (channel) => {
      return programmes.filter(p => p.channelId === channel.id);
    },
    video: (channel) => ({
      liveURL: (args) => `https://live.example.com/${channel.id}`,
      catchUpURL: (args) => `https://catchup.example.com/${channel.id}`,
      drmRequired: channel.isVip,
      drmLicenseToken: channel.isVip ? 'mock-token' : null
    }),
    logoURL: (channel, { screenScale, clientType }) => 
      `https://logos.example.com/${channel.id}/${screenScale}/${clientType}`,
    liveImageURL: (channel, { screenScale, imageName }) =>
      `https://images.example.com/${channel.id}/live/${screenScale}/${imageName}`,
    studioProfile: (channel) => ({ id: `studio-${channel.id}` }),
    __resolveReference: (reference) => {
      return channels.find(c => c.id === reference.id);
    }
  },
  Programme: {
    channel: (programme) => {
      return channels.find(c => c.id === programme.channelId);
    },
    thumbnailURL: (programme, { screenScale, clientType }) =>
      `https://thumbnails.example.com/${programme.id}/${screenScale}/${clientType}`,
    __resolveReference: (reference) => {
      return programmes.find(p => p.id === reference.id);
    }
  }
};

const server = new ApolloServer({ schema: buildSubgraphSchema({ typeDefs, resolvers }) });
server.listen({ port: port }).then(({ url }) => {
  console.log(`🚀 Channels subgraph ready at ${url}`);
}).catch(err => { console.error(err) });
