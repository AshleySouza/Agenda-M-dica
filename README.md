# Saúde Conecta

Sistema de agenda médica para uma unidade de saúde, feito em **Java com Spring Boot**, com interface em React. O projeto usa somente dados fictícios e não representa um sistema oficial do Governo Federal.

## Demonstração online

**https://agenda-m-dica-phi.vercel.app**

A versão publicada (Vercel, pasta `frontend`, com `VITE_DEMO=true`) roda só o frontend, em modo demonstração: a API é simulada no navegador (`frontend/src/demo.ts`), com as mesmas regras do backend e os mesmos dados fictícios. O login também é simulado e não protege nada: entre com `admin` e `saude123`. A autenticação de verdade é a do Spring Security, no backend. As alterações ficam salvas no próprio navegador e podem ser desfeitas em **Restaurar dados**, no rodapé. A cada novo dia os dados são recriados.

A Vercel publica de novo a cada push na `main`. O workflow `.github/workflows/pages.yml` também deixa o projeto pronto para o GitHub Pages. Para rodar o modo demonstração localmente:

```bash
cd frontend
VITE_DEMO=true npm run dev
```

## Funcionalidades

- **Login:** acesso com usuário e senha, com bloqueio temporário após 5 tentativas erradas.
- **Visão geral:** indicadores do dia, próximos atendimentos, fila, atividade recente e ocupação.
- **Agenda médica:** visão por dia, semana e mês, com busca e filtros por status e profissional.
- **Agendamento:** mostra só os horários livres da jornada e impede conflitos de profissional e de paciente.
- **Fila de atendimento:** ordenada por prioridade e horário de chegada.
- **Pacientes:** cadastro com validação de CPF, busca e histórico de consultas.
- **Profissionais:** jornada, consultas do dia e horários sem consulta.
- **Encaminhamentos:** criação e acompanhamento entre especialidades.
- **Relatórios:** indicadores por período e exportação em CSV.

## Tecnologias

- **Backend:** Java 21, Spring Boot 3.5, Spring Security, Spring Data JPA, Bean Validation e Flyway.
- **Banco:** PostgreSQL 16.
- **Frontend:** React 18, TypeScript e Vite.
- **Infraestrutura local:** Docker Compose e Nginx.

## Executar com Docker

Com o Docker Desktop aberto, na raiz do projeto:

```powershell
docker compose up --build
```

| Serviço | Endereço |
| --- | --- |
| Interface | `http://localhost:5173` |
| API | `http://localhost:8081/api` |
| PostgreSQL | `localhost:5433` |

### Acesso

No modo de demonstração, entre com o usuário `admin` e a senha `saude123`. Esses dados aparecem na tela de login enquanto a senha de demonstração estiver valendo.

Para usar outra senha, defina `APP_ADMIN_PASSWORD` no arquivo `.env` e reinicie com `docker compose up -d`. O mesmo passo redefine uma senha esquecida. Com `APP_DEMO_DATA=false`, essa variável é obrigatória na primeira execução.

Para mudar portas ou senha do banco, copie `.env.example` para `.env`. Na primeira execução, o banco recebe dados fictícios com datas próximas do dia atual. Para apagar tudo e recriar esses dados:

```powershell
docker compose down -v
docker compose up --build
```

## Executar para desenvolvimento

Requer Java 21, Maven e Node.js 22 ou mais recente. Use um terminal para cada parte:

```powershell
# 1. Banco
docker compose up -d postgres

# 2. Backend, na porta 8081
cd backend
mvn spring-boot:run

# 3. Frontend, na porta 5173
cd frontend
npm install
npm run dev
```

## Testes

```powershell
cd backend
mvn test

cd ../frontend
npm test
```

Os testes de integração do backend criam um PostgreSQL temporário com Testcontainers. Sem o Docker aberto, eles são ignorados.

## API

Todos os caminhos exigem login, exceto `/api/auth/login` e `/api/auth/demo`. A sessão usa um cookie `HttpOnly` e termina após 30 minutos sem requisições; com a tela aberta e visível, a atualização automática a mantém ativa. Gravações precisam enviar o valor do cookie `XSRF-TOKEN` no cabeçalho `X-XSRF-TOKEN`.

| Método | Caminho | Descrição |
| --- | --- | --- |
| POST | `/api/auth/login` | Entra, com `username` e `password` em formato de formulário |
| POST | `/api/auth/logout` | Sai |
| GET | `/api/auth/demo` | Acesso de demonstração, ou 204 se estiver desativado |
| GET | `/api/auth/me` | Dados do usuário da sessão |
| GET, POST | `/api/patients` | Lista e cadastra pacientes |
| GET | `/api/patients/{id}/appointments` | Últimas 20 consultas do paciente |
| GET | `/api/professionals` | Lista profissionais |
| GET | `/api/professionals/{id}/slots?date=` | Horários livres em uma data |
| GET | `/api/specialties` | Lista especialidades |
| GET | `/api/appointments?from=&to=` | Consultas de um período |
| POST | `/api/appointments` | Agenda uma consulta |
| PATCH | `/api/appointments/{id}/status` | Muda o status da consulta |
| GET | `/api/queue` | Fila do dia |
| POST | `/api/queue/next` | Chama o próximo paciente |
| GET, POST | `/api/referrals` | Lista e cria encaminhamentos |
| PATCH | `/api/referrals/{id}/status` | Muda o status do encaminhamento |

### Fluxo da consulta

Agendado → Confirmado → Aguardando → Em atendimento → Finalizado

- A confirmação é opcional: a chegada pode ser registrada direto em uma consulta agendada.
- A chegada só pode ser registrada no dia da consulta.
- O cancelamento é possível até o início do atendimento e libera o horário.

## Limitações

- **Todos os usuários têm o mesmo acesso.** Não há perfis de permissão nem registro de quem fez cada alteração. Não use dados reais sem antes adicionar esses controles.
- Só o primeiro usuário é criado automaticamente; não há tela para cadastrar outros.
- Para publicar, use HTTPS, troque as senhas padrão e defina `APP_SECURE_COOKIE=true`.
- Profissionais, especialidades e unidades são cadastrados direto no banco.
