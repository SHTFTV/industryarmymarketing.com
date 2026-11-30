import fs from 'node:fs';
import path from 'node:path';
import {fetchNetworkPosts,mergePosts} from '../src/lib/networkPosts.mjs';
const target=path.join(process.cwd(),'src/data/buildJournal.json');
const journal=JSON.parse(fs.readFileSync(target,'utf8'));
try {
 const network=await fetchNetworkPosts();
 const merged=mergePosts(journal,network);
 if(merged.length!==journal.length)fs.writeFileSync(target,JSON.stringify(merged,null,2)+'\n');
 console.log(`IAM source sync complete: ${merged.length} articles; existing reviewed editions preserved.`);
} catch(error) {
 console.warn('IAM source sync unavailable; retaining the reviewed repository journal: '+error.message);
}
