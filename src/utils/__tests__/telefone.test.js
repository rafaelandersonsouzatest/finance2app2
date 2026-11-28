import { numeroBrasileiro, telefoneArrumado, telefonesSemRepeticao } from '../telefone';

describe('telefones dos contatos de emergência', () => {
  it('os 6 jeitos do mesmo contato (print do usuário) viram 2 números', () => {
    const daAgenda = [
      '0413199820273 2',
      '0413199442273 2',
      '031 99442-2732',
      '+55 31 9442-2732',
      '03199820273 2',
      '+553194422732',
    ];
    expect(telefonesSemRepeticao(daAgenda)).toEqual(['(31) 99820-2732', '(31) 99442-2732']);
  });

  it('reconhece os formatos brasileiros', () => {
    expect(numeroBrasileiro('(31) 99442-2732')).toBe('31994422732');
    expect(numeroBrasileiro('5531994422732')).toBe('31994422732');
    expect(numeroBrasileiro('31 9442-2732')).toBe('31994422732'); // sem o 9
    expect(numeroBrasileiro('(31) 3333-4444')).toBe('3133334444'); // fixo
    expect(numeroBrasileiro('0 21 31 3333-4444')).toBe('3133334444'); // fixo com operadora
  });

  it('não adivinha o que não dá para ter certeza', () => {
    expect(numeroBrasileiro('99442-2732')).toBeNull(); // sem DDD
    expect(numeroBrasileiro('+1 415 555 2671')).toBeNull(); // outro país
    expect(numeroBrasileiro('192')).toBeNull();
    expect(numeroBrasileiro('')).toBeNull();
  });

  it('arruma para mostrar; o resto fica como veio', () => {
    expect(telefoneArrumado('+553194422732')).toBe('(31) 99442-2732');
    expect(telefoneArrumado('3133334444')).toBe('(31) 3333-4444');
    expect(telefoneArrumado(' +1 415 555 2671 ')).toBe('+1 415 555 2671');
    expect(telefoneArrumado('99442-2732')).toBe('99442-2732');
  });

  it('sem repetição também para número de fora e ignora vazios', () => {
    expect(telefonesSemRepeticao(['+1 415 555 2671', '+14155552671', '', null])).toEqual(['+1 415 555 2671']);
  });
});
