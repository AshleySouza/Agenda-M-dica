# Saúde Conecta

Aplicação responsiva de demonstração para a gestão de atendimentos em uma unidade pública de saúde. O projeto usa somente dados fictícios e não representa um sistema oficial do Governo Federal.

## O que está disponível

- Dashboard com indicadores, agenda, fila e ocupação.
- Agenda com busca, filtros, confirmação, início e cancelamento de consultas.
- Detecção de conflito de horário por profissional.
- Cadastro e consulta de pacientes em painel lateral.
- Fila com chamada e finalização de atendimento.
- Escala e disponibilidade de profissionais.
- Acompanhamento de encaminhamentos.
- Relatório com indicadores e exportação em CSV.
- Feedback de ações, confirmações críticas, estados vazios e navegação responsiva.
- Backend Spring Boot com PostgreSQL, JPA e migração inicial do Flyway.

## Tecnologias

- Frontend: React 18, TypeScript, Vite e Lucide Icons.
- Backend: Java 21, Spring Boot 3, Spring Data JPA, Bean Validation e Flyway.
- Banco: PostgreSQL 16.
- Infraestrutura local: Docker Compose e Nginx.

## Executar somente o frontend

```powershell
cd frontend
npm install
npm run dev
```

Acesse `http://localhost:5173`.

## Executar a solução com Docker

```powershell
docker compose up --build
```

- Interface: `http://localhost:5173`
- API: `http://localhost:8080`
- PostgreSQL: `localhost:5432`

## Build de produção

```powershell
cd frontend
npm run build
```

Os arquivos otimizados serão gerados em `frontend/dist`.

## Observações

A experiência de portfólio funciona de forma independente no frontend, com estado local e dados fictícios. A base Java/PostgreSQL está preparada para a evolução dos fluxos para persistência real, autenticação e auditoria.
