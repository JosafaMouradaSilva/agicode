# AGICODE Soluções Web — Site Institucional, Blog SEO & Gestão de Leads

## Como colocar sua logo
1. Coloque seu arquivo transparente da logo em `public/img/agicode-logo-png.png` (ou envie uma nova logo diretamente pelo Painel Administrativo em `/admin` -> **Logo, Contato & Textos**).
2. A logo é exibida no cabeçalho e no rodapé. Se a imagem não carregar, o nome da marca é exibido no lugar.

## Como rodar localmente
1. Copie `.env.example` para `.env` e ajuste sua `MONGO_URI` (MongoDB local ou MongoDB Atlas).
2. Instale as dependências:
   ```bash
   npm install
   ```
3. Inicie o servidor:
   ```bash
   npm start
   ```
4. Acesse:
   - Site: `http://localhost:3000`
   - Painel Admin: `http://localhost:3000/admin` (usuário e senha definidos no `.env`)
   - Sitemap XML: `http://localhost:3000/sitemap.xml`

## Conteúdo e SEO
- Os novos serviços são incluídos automaticamente em bancos vazios. Para atualizar um banco já existente, execute `npm run atualizar-catalogo` uma vez. O comando acrescenta serviços ausentes, atualiza os textos originais e preserva as personalizações existentes. Confira preços, prazos e demais dados no painel.
- Para aplicar os preços de referência atuais a um catálogo anterior, execute `npm run atualizar-precos`. Serviços com preço ou descrição personalizados são preservados e devem ser revisados no painel.
- Ao criar ou editar um artigo ou serviço, envie uma imagem principal e, se desejar, selecione várias imagens adicionais. Na edição, marque as imagens existentes que deseja remover e salve; uma nova imagem principal substitui a anterior. Remover imagens do conteúdo não apaga os arquivos de `public/uploads`.
- Defina `SITE_URL` no `.env` com o endereço público completo (por exemplo, `https://www.seudominio.com.br`) para gerar URLs canônicas e o sitemap corretos.
- Após publicar, envie o sitemap ao Google Search Console e acompanhe a indexação. SEO não garante posições ou quantidade de contatos.

## Publicação na Vercel
- Configure `MONGO_URI`, `SESSION_SECRET`, `ADMIN_USER` e `ADMIN_PASS` no ambiente Production da Vercel. Use uma senha e um segredo de sessão fortes e mantenha seus valores privados. Configure também `SITE_URL` com o endereço público.
- Após alterar as variáveis, faça um novo deploy. O MongoDB precisa aceitar conexões da Vercel.
- O envio de imagens pelo painel requer armazenamento persistente externo e está indisponível na Vercel até ser configurado. Arquivos locais em `public/uploads` não são publicados pelo Git.
- As sessões ainda usam memória local e podem expirar ou não ser reconhecidas entre instâncias da Vercel. Um armazenamento compartilhado de sessões é necessário para uso confiável do painel.
