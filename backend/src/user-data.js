'use strict';
/**
 * Export and delete my data (octopus-kit server/user-data.js). `user_id` holds the username.
 * Progress, music details and ratings hang off an entry and go with it (ON DELETE CASCADE).
 */
const { userData } = require('octopus-kit/server');

function createUserData({ pool, authUrl, select, ...rest }) {
  const need = u => { if (!u) throw new Error('no person to match'); return u; };
  return userData({
    slug: 'media', authUrl, ...rest,
    exportData: async ({ username }) => ({
      entries: (await pool.query(`${select} WHERE me.user_id = $1 ORDER BY me.created_at`, [need(username)])).rows,
    }),
    deleteData: async ({ username }) => ({
      entries: (await pool.query('DELETE FROM media_entries WHERE user_id = $1', [need(username)])).rowCount,
    }),
  });
}

/** The kit speaks Express; this is the small part of it the route uses, on a Fastify reply. */
function onFastify(handler) {
  return (req, reply) => {
    const res = {
      set: (k, v) => { reply.header(k, v); return res; },
      status: code => { reply.code(code); return res; },
      json: body => { reply.send(body); return reply; },
    };
    return handler(req, res);
  };
}

module.exports = { createUserData, onFastify };
