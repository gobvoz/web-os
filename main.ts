import { Kernel } from './core/kernel/kernel';

async function bootstrap() {
  const kernel = new Kernel();
  await kernel.boot();

  console.log('WebOS started');
}

bootstrap();
