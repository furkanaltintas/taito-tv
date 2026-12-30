import {networkInterfaces} from 'node:os';

const PRIVATE = /^(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)/;
/** Networks that only exist inside this computer: a phone cannot reach them. */
const VIRTUAL = /vethernet|virtual|vmware|vmnet|vbox|wsl|docker|^br-|^veth|^utun|^tun|^tap|tailscale|zerotier/i;

/** This computer's addresses on the home or office network, the likeliest one first. */
export function lanAddresses(interfaces = networkInterfaces()): string[] {
  return Object.entries(interfaces)
    .flatMap(([name, addresses]) => (addresses ?? []).map((address) => ({name, ...address})))
    .filter(({family, internal, address}) => family === 'IPv4' && !internal && PRIVATE.test(address))
    .sort((a, b) => Number(VIRTUAL.test(a.name)) - Number(VIRTUAL.test(b.name)) || Number(a.address.startsWith('172.')) - Number(b.address.startsWith('172.')))
    .map(({address}) => address);
}
