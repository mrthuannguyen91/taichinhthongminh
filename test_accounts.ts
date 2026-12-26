import { db } from './src/lib/firebase';

async function run() {
  const snapshot = await db.collection('accounts').get();
  snapshot.forEach((doc: any) => {
    console.log(doc.id, doc.data().name, doc.data().type);
  });
}
run();
