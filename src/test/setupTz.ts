/// <reference types="node" />
// Run every test in a zone behind UTC so code that mixes up local and UTC dates fails here,
// even on machines and CI runners set to UTC.
process.env.TZ = 'America/Los_Angeles'
