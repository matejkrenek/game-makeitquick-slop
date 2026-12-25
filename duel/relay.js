// The TURN server that passes a duel with a friend on when their networks allow no straight way between them, such as when the provider hides many homes behind one address.
// A free account at https://www.expressturn.com gives the name and the password, 1000 GB a month. Anybody can read them here, so they must be used for nothing else
// If they are empty, the game has the straight way only
const username = '000000002113666351';
const credential = 'Ht70WEVlm2TdNtrgRzPjorjoT+k=';

const HOST = 'free.expressturn.com:3478';
export const RELAY = username && credential ? { urls: [`turn:${HOST}?transport=udp`, `turn:${HOST}?transport=tcp`], username, credential } : undefined;
