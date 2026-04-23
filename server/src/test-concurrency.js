import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { clonePlaylist } from './features/playlist/controller.js';
import Playlist from './models/Playlist.js';


dotenv.config({ path: '.env' });

async function run() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected.');

    // Create a dummy user
    const userId = new mongoose.Types.ObjectId();
    
    // Create an initial playlist
    const sourcePlaylist = await Playlist.create({
      name: `Test Playlist ${Date.now()}`,
      owner: userId,
      tracks: [],
      isPublic: false
    });
    console.log(`Created source playlist: ${sourcePlaylist.name}`);

    // Mock Express req and res
    const req = {
      params: { id: sourcePlaylist._id },
      user: { id: userId.toString() }
    };

    // We'll run multiple clone requests concurrently to trigger the naming collision
    const numRequests = 5;
    const promises = [];

    for (let i = 0; i < numRequests; i++) {
      promises.push(new Promise((resolve, reject) => {
        const res = {
          status: function(code) {
            this.statusCode = code;
            return this;
          },
          json: function(data) {
            resolve({ statusCode: this.statusCode, data });
          }
        };
        // Run clonePlaylist
        clonePlaylist(req, res).catch(reject);
      }));
    }

    console.log(`Running ${numRequests} concurrent clone requests...`);
    const results = await Promise.all(promises);
    
    let successCount = 0;
    
    for (const r of results) {
      if (r.statusCode === 201) successCount++;
      else console.log('Failed:', r);
    }
    
    console.log(`Success: ${successCount}`);
    
    // Check the DB
    const copies = await Playlist.find({ owner: userId, name: { $regex: sourcePlaylist.name } });
    console.log(`Playlists found in DB with base name: ${copies.length} (including original)`);
    copies.forEach(c => console.log(` - ${c.name}`));

  } catch (err) {
    console.error(err);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected.');
  }
}

run();
