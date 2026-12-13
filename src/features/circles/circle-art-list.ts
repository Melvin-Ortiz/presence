// The 30 illustrated circle images (assets/images/circles). Pure list: ids are stored as
// circles.emblem = 'a:<id>'. The files are required in circle-art.ts. Each sits on its own soft tint.
export const CIRCLE_ART: readonly { id: string; name: string; tint: readonly [string, string] }[] =
  [
    { id: 'casa', name: 'Casa', tint: ['#FDE68A', '#FCA5A5'] },
    { id: 'balon', name: 'Balón', tint: ['#BBF7D0', '#6EE7B7'] },
    { id: 'mochila', name: 'Mochila', tint: ['#BFDBFE', '#A5B4FC'] },
    { id: 'maleta', name: 'Maleta', tint: ['#BAE6FD', '#99F6E4'] },
    { id: 'cafe', name: 'Café', tint: ['#FED7AA', '#FBCFE8'] },
    { id: 'maletin', name: 'Maletín', tint: ['#E2E8F0', '#C7D2FE'] },
    { id: 'biberon', name: 'Biberón', tint: ['#FDE68A', '#FCA5A5'] },
    { id: 'huellas', name: 'Mascota', tint: ['#BBF7D0', '#6EE7B7'] },
    { id: 'pastel', name: 'Pastel', tint: ['#BFDBFE', '#A5B4FC'] },
    { id: 'regalo', name: 'Regalo', tint: ['#BAE6FD', '#99F6E4'] },
    { id: 'auto', name: 'Auto', tint: ['#FED7AA', '#FBCFE8'] },
    { id: 'llaves', name: 'Llaves', tint: ['#E2E8F0', '#C7D2FE'] },
    { id: 'pizza', name: 'Pizza', tint: ['#FDE68A', '#FCA5A5'] },
    { id: 'videojuegos', name: 'Videojuegos', tint: ['#BBF7D0', '#6EE7B7'] },
    { id: 'auriculares', name: 'Música', tint: ['#BFDBFE', '#A5B4FC'] },
    { id: 'guitarra', name: 'Guitarra', tint: ['#BAE6FD', '#99F6E4'] },
    { id: 'camara', name: 'Cámara', tint: ['#FED7AA', '#FBCFE8'] },
    { id: 'palomitas', name: 'Cine', tint: ['#E2E8F0', '#C7D2FE'] },
    { id: 'beisbol', name: 'Béisbol', tint: ['#FDE68A', '#FCA5A5'] },
    { id: 'bicicleta', name: 'Bicicleta', tint: ['#BBF7D0', '#6EE7B7'] },
    { id: 'tienda', name: 'Campamento', tint: ['#BFDBFE', '#A5B4FC'] },
    { id: 'surf', name: 'Surf', tint: ['#BAE6FD', '#99F6E4'] },
    { id: 'palmera', name: 'Playa', tint: ['#FED7AA', '#FBCFE8'] },
    { id: 'pesas', name: 'Gimnasio', tint: ['#E2E8F0', '#C7D2FE'] },
    { id: 'libro', name: 'Libro', tint: ['#FDE68A', '#FCA5A5'] },
    { id: 'laptop', name: 'Laptop', tint: ['#BBF7D0', '#6EE7B7'] },
    { id: 'graduacion', name: 'Graduación', tint: ['#BFDBFE', '#A5B4FC'] },
    { id: 'avion', name: 'Avión', tint: ['#BAE6FD', '#99F6E4'] },
    { id: 'brujula', name: 'Brújula', tint: ['#FED7AA', '#FBCFE8'] },
    { id: 'mapa', name: 'Mapa', tint: ['#E2E8F0', '#C7D2FE'] },
  ];

export function circleArtInfo(id: string) {
  return CIRCLE_ART.find((a) => a.id === id) ?? null;
}
