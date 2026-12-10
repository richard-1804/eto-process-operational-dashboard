# ETO — Front-end

Site estático sem build. Estrutura:

```
index.html          HTML semântico (header, main, search, section, article, dialog, dl, time…)
img/logo.png        logotipo do cliente
css/tokens.css      cores claro/escuro e cores dos botões (variáveis)
css/base.css        reset, campos, botões, foco visível
css/layout.css      cabeçalho, indicadores, filtros, abas, grades
css/components.css  cards, diálogos, tabela, avisos
css/print.css       impressão sempre em tema claro
js/config.js        endereço da API  <-- edite antes de publicar
js/api.js           chamadas ao backend
js/state.js         estado e escolhas da interface
js/render.js        desenho da tela      js/filters.js   filtros
js/cards.js         cards e anexos       js/turno.js     turno, virada, relatórios
js/geral.js         "Editar Geral"       js/export.js    Excel (SheetJS sob demanda)
js/dialogs.js       <dialog>, confirmar() e perguntar()  js/theme.js  aparência (claro/escuro/automático)
js/main.js          eventos e inicialização
```

Acessibilidade: link "ir para o conteúdo", rótulos em todos os campos, abas com `role="tablist"`
(setas/Home/End), diálogos nativos com foco preso, foco visível, avisos em `role="status"`,
contraste revisado nos dois temas e `prefers-reduced-motion`.
