const swaggerAutogen = require('swagger-autogen')();

const doc = {
  info: {
    title: 'Twitter/X Clone',
    description: 'BackEnd'
  },
  host: 'localhost:3000',
  schemes: ['http'],
  securityDefinitions: {
    bearerAuth: {
      type: 'apiKey',
      name: 'Authorization',
      in: 'header',
      description: 'Usar: Bearer <token>'
    }
  }
};

const outputFile = './swagger.json';
const endpointsFiles = ['./app.js'];

swaggerAutogen(outputFile, endpointsFiles, doc);
