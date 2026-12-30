import {NetworkInterfaceInfo} from 'node:os';
import {lanAddresses} from './lan';

const at = (address: string, internal = false) => [{address, internal, family: 'IPv4'} as NetworkInterfaceInfo];

describe('lanAddresses', () => {
  it('puts the real network before the ones inside the computer', () => {
    expect(
      lanAddresses({
        'vEthernet (WSL)': at('172.28.0.1'),
        'VirtualBox Host-Only Network': at('192.168.56.1'),
        'Wi-Fi': at('192.168.1.20'),
        Loopback: at('127.0.0.1', true),
      }),
    ).toEqual(['192.168.1.20', '192.168.56.1', '172.28.0.1']);
  });

  it('never offers a public address', () => {
    expect(lanAddresses({eth0: at('8.8.4.4')})).toEqual([]);
  });
});
