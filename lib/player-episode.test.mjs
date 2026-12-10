import { test } from "node:test";
import assert from "node:assert/strict";
import { getAllEpisodes, toPlayerEpisode } from "./episodes.ts";

test("toPlayerEpisode maps catalog fields the player needs", async () => {
    const all = await getAllEpisodes();
    const ep = all.find((e) => e.media.youtubeId) ?? all[0];
    const p = toPlayerEpisode(ep);
    assert.deepEqual(Object.keys(p).sort(), [
        "accentHex", "appleUrl", "audioUrl", "coverImage", "durationSeconds",
        "guestNames", "slug", "spotifyUrl", "title", "youtubeId",
    ]);
    assert.equal(p.slug, ep.slug);
    assert.equal(p.title, ep.title);
    assert.equal(p.guestNames, ep.guests.map((g) => g.name).join(" & "));
    assert.equal(p.coverImage, ep.media.coverImage);
    assert.equal(p.accentHex, ep.media.accentHex);
    assert.equal(p.audioUrl, ep.media.rssAudioUrl);
    assert.equal(p.durationSeconds, ep.durationSeconds);
    assert.equal(p.youtubeId, ep.media.youtubeId);
    assert.equal(p.spotifyUrl, ep.media.spotifyUrl);
    assert.equal(p.appleUrl, ep.media.appleUrl);
});
