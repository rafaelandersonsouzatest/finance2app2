import { Contact, requestPermissionsAsync } from 'expo-contacts';

// Escolher um contato da agenda do celular (expo-contacts, APK 1.19.7).
// Usado pelos contatos de emergência da Gestação e da Ficha de Saúde.
// Devolve:
// - { nome, telefones } quando a pessoa escolheu alguém (telefones sem repetição);
// - null quando ela fechou a agenda sem escolher;
// - { indisponivel: true } sem permissão ou sem agenda (a tela deixa digitar).
export async function escolherContatoDaAgenda() {
  try {
    const { granted } = await requestPermissionsAsync();
    if (!granted) return { indisponivel: true };
    const c = await Contact.presentPicker();
    if (!c) return null;
    const [nome, fones] = await Promise.all([c.getFullName(), c.getPhones()]);
    const telefones = [...new Set((fones || []).map((f) => f.number).filter(Boolean))];
    return { nome: nome || '', telefones };
  } catch (e) {
    console.warn('Agenda indisponível:', e?.message);
    return { indisponivel: true };
  }
}
