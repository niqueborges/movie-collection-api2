import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './src/app.module';
import * as fs from 'fs';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const config = new DocumentBuilder()
    .setTitle('Movie Collection API')
    .setDescription('REST API for managing movies, personal watchlists, and user reviews')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
    
  const document = SwaggerModule.createDocument(app, config);
  
  fs.writeFileSync('./docs/swagger.json', JSON.stringify(document, null, 2));
  console.log('Swagger JSON generated at ./docs/swagger.json');
  process.exit(0);
}

bootstrap();
