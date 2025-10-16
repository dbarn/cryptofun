import { app, scheduler } from './container';

const port = process.env.PORT ? Number(process.env.PORT) : 3000;

scheduler.start();

app.listen(port, () => {
  console.log(`Recommendation service listening on port ${port}`);
});
