# Saúde Conecta

Sistema de agenda médica para uma unidade de saúde, feito em **Java com Spring Boot**, com interface em React. O projeto usa somente dados fictícios e não representa um sistema oficial do Governo Federal.

## Demonstração online

**https://agenda-m-dica-phi.vercel.app**

A versão publicada (Vercel, pasta `frontend`, com `VITE_DEMO=true`) roda só o frontend, em modo demonstração: a API é simulada no navegador (`frontend/src/demo.ts`), com as mesmas regras do backend e os mesmos dados fictícios. As alterações ficam salvas no próprio navegador e podem ser desfeitas em **Restaurar dados**, no rodapé. A cada novo dia os dados são recriados.

A Vercel publica de novo a cada push na `main`. O workflow `.github/workflows/pages.yml` também deixa o projeto pronto para o GitHub Pages. Para rodar o modo demonstração localmente:

```bash
cd frontend
VITE_DEMO=true npm run dev
```

## Funcionalidades

- **Visão geral:** indicadores do dia, próximos atendimentos, fila, atividade recente e ocupação.
- **Agenda médica:** visão por dia, semana e mês, com busca e filtros por status e profissional.
- **Agendamento:** mostra só os horários livres da jornada e impede conflitos de profissional e de paciente.
- **Fila de atendimento:** ordenada por prioridade e horário de chegada.
- **Pacientes:** cadastro com validação de CPF, busca e histórico de consultas.
- **Profissionais:** jornada, consultas do dia e horários sem consulta.
- **Encaminhamentos:** criação e acompanhamento entre especialidades.
- **Relatórios:** indicadores por período e exportação em CSV.

## Tecnologias

- **Backend:** Java 21, Spring Boot 3.5, Spring Data JPA, Bean Validation e Flyway.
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

Para mudar portas ou senha, copie `.env.example` para `.env`. Na primeira execução, o banco recebe dados fictícios com datas próximas do dia atual. Para apagar tudo e recriar esses dados:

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

| Método | Caminho | Descrição |
| --- | --- | --- |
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

- **Não há login nem controle de acesso.** A usuária exibida na tela é fixa. Por isso, o Docker Compose expõe as portas somente neste computador. Não use dados reais nem publique o sistema sem antes adicionar autenticação e auditoria.
- Profissionais, especialidades e unidades são cadastrados direto no banco.
