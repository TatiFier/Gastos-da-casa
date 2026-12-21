# Gastos da casa

App de controle de gastos do casal (fixos, parcelados, compras, Pix, entradas, limites por categoria).

- Site estático publicado no GitHub Pages; instala na Tela de Início do iPhone pelo Safari.
- Dados e login no Firebase (Firestore + Authentication por e-mail/senha). As regras em `firestore.rules` liberam acesso só aos e-mails do casal.
- `firebase-config.js` tem a configuração pública do projeto Firebase (não é segredo).
- O botão "Lançar com o Claude" usa a API da Anthropic com a chave cadastrada em Ajustes (guardada no Firestore, visível só ao casal).
- Abrir `.../?notif=<texto>` preenche e lê uma notificação automaticamente (útil com Atalhos do iPhone).
- `vendor/` traz o Firebase JS SDK 13.5.1 (compat) e o SDK da Anthropic empacotado.
