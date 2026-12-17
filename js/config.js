// Configuration réseau — Quiz Battle
// On utilise ntfy.sh : un service de messagerie temps réel GRATUIT et SANS COMPTE.
// (Tu peux héberger ton propre ntfy un jour et changer NTFY_BASE, mais ce n'est pas nécessaire.)

export const NTFY_BASE = "https://ntfy.sh";

// Étiquette unique de CETTE application : évite de croiser les messages d'autres gens
// qui utiliseraient ntfy. Les « parties ouvertes » visibles sont celles des joueurs
// qui utilisent CE site (même étiquette).
export const TAG = "qbz-9f3k";

export const INDEX_TOPIC = `${TAG}-idx`;
export const gameTopic = (code) => `${TAG}-g-${code}`;
