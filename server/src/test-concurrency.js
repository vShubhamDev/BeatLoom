import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { clonePlaylist } from './features/playlist/controller.js';
import Playlist from './models/Playlist.js';


dotenv.config({ path: '.env' });

async function run() {
  if (!process.env.MONGODB_URI?.includes('test') && !process.env.MONGODB_URI?.includes('localhost')) {
    console.error('Aborting: MONGODB_URI must contain "test" or "localhost" for safety.');
    process.exit(1);
  }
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
    const createdIds = [sourcePlaylist._id];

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
        const timeout = setTimeout(() => reject(new Error('Timeout')), 1000);
        const res = {
          status: function(code) { this.statusCode = code; return this; },
          json: function(data) { clearTimeout(timeout); resolve({ statusCode: this.statusCode, data }); },
          send: function(data) { clearTimeout(timeout); resolve({ statusCode: this.statusCode, data }); },
          end: function() { clearTimeout(timeout); resolve({ statusCode: this.statusCode }); }
        };
        // Run clonePlaylist
        clonePlaylist(req, res).catch(e => { clearTimeout(timeout); reject(e); });
      }));
    }

    console.log(`Running ${numRequests} concurrent clone requests...`);
    const results = await Promise.all(promises);
    
    let successCount = 0;
    
    for (const r of results) {
      if (r.statusCode === 201) {
        successCount++;
        if (r.data?.playlist?._id) createdIds.push(r.data.playlist._id);
      } else {
        console.log('Failed:', r);
      }
    }
    
    console.log(`${successCount}/${numRequests} succeeded.`);
    
  } catch (err) {
    console.error('Test failed with error:', err);
  } finally {
    if (typeof Playlist !== 'undefined' && typeof createdIds !== 'undefined' && createdIds.length) {
       await Playlist.deleteMany({ _id: { $in: createdIds } });
       console.log('Cleaned up test playlists.');
    }
    mongoose.disconnect();
    console.log('Disconnected.');
  }
}

run();
