# CellTech Panamby — integração do Caixa

## Escopo

O módulo acrescenta operações à API existente `POST /api/interna`, usando a
mesma autenticação por cookie, o mesmo esquema de registros JSON e a mesma
confirmação de senha das vendas atuais. Nenhuma tabela ou registro legado é
removido ou migrado nesta etapa. O código de demonstração separado ainda
precisa ser conectado a este contrato.

A configuração `CELLTECH_PDV_ENABLED=1` habilita as operações novas. Mantenha
desabilitada até a validação em homologação. A variável é exclusivamente de
servidor. Configure um banco isolado para o ambiente de homologação; não use a
URL de produção em um preview que permita escrita.

## Contrato

Todos os valores novos enviados por esta API são centavos inteiros.
As coleções antigas permanecem em reais.

* `statusPDV`: retorna `habilitado`.
* `listarProdutosPDV`: retorna os produtos da coleção `EstoqueProdutosPDV`.
* `salvarProdutoPDV`: exige administrador e senha de confirmação. Campos:
  `descricao`, `sku` opcional, `quantidade`, `custoCentavos`,
  `precoCentavos`, `status` (Ativo/Inativo); para editar, envie
  `idProduto` e `versao` obtida do campo `Versao`.
* `listarVendasPDV`: retorna as vendas próprias para funcionários ou todas
  para administradores; aceita pesquisa e datas inicial/final.
* `cadastrarVendaPDV`: exige senha de confirmação, chave idempotente UUID,
  dados do cliente, itens e pagamentos. Cada celular exige um ID de estoque
  distinto e quantidade 1. Produtos vinculados têm custo e disponibilidade
  definidos pelo servidor. Produtos ou serviços avulsos exigem descrição e
  custo. O CPF é obrigatório para venda de celular, conforme a API legada.

Exemplo de corpo (somente ilustrativo):

```json
{
  "acao": "cadastrarVendaPDV",
  "idempotencia": "8dcc76d0-746e-4c76-8322-12a1b7ea2a5a",
  "nome": "Cliente demonstração",
  "cpf": "CPF válido do cliente quando necessário",
  "telefone": "",
  "observacoes": "",
  "senhaConfirmacao": "informada na tela autenticada",
  "itens": [
    {"tipo":"celular","idEstoque":"ID_DO_ESTOQUE","quantidade":1,"precoCentavos":300000,"descontoCentavos":0,"garantiaDias":90},
    {"tipo":"avulso","descricao":"Película","quantidade":2,"precoCentavos":3000,"custoCentavos":1000,"garantiaDias":0}
  ],
  "descontoGeralCentavos": 6000,
  "pagamentos": [
    {"forma":"PIX","valorCentavos":200000,"parcelas":1},
    {"forma":"Crédito","valorCentavos":100000,"parcelas":2}
  ]
}
```

A resposta contém `venda`, com resumo, itens, pagamentos, descontos, custo e
lucro calculados pelo servidor; gere o recibo a partir dessa resposta, sem
recalcular ou inventar identificadores. Não grave o recibo como venda nova.
Mantenha a mesma chave idempotente durante novas tentativas de uma operação
cujo resultado ainda não foi confirmado. Após confirmar o resultado, use uma
nova chave para outra venda.

## Compatibilidade e integridade

O Caixa grava um registro agregado na coleção `VendasPDV`. Para cada celular,
registra uma linha em `Vendas` com os campos legados e `ID Caixa`,
preservando a relação de estoque, a baixa no site e o mecanismo já existente
de aprovação de comissão. A API de dashboard utiliza o total do Caixa e exclui
suas linhas espelhadas para evitar duplicação do faturamento.

A baixa de estoque, linhas legadas e registro agregado usam uma única
instrução SQL com bloqueio de linhas e verificação dos dados originais. Se
algum item mudar durante a operação, a venda não é gravada. A edição e a
exclusão individual de uma linha legada de venda PDV são bloqueadas, pois
precisam de uma operação de estorno do Caixa completo.

A regra de comissão dos celulares permanece a existente. Acessórios e serviços
não geram comissão nova nesta etapa. Serviços avulsos do Caixa ainda não
liquidam ordens de serviço já abertas: não os use para cobrar uma OS que já
tenha sido contabilizada por outro fluxo. A integração de todos os relatórios,
recibos, OS, estornos e telas continua pendente.

## Validação e entrada em produção

Os testes de unidade usam uma implementação simulada de armazenamento.
Eles validam os cálculos, os contratos e as condições de conflito. A instrução
SQL ainda precisa ser testada em PostgreSQL real, com o esquema existente
(inclusive concorrência e recuperação após falha de conexão).

Antes de habilitar em produção:
1. Identificar a implantação atual e fazer backup validado em destino isolado,
   usando acesso autorizado ao Neon. Não incluir credenciais no GitHub.
2. Confirmar a estrutura e as restrições de ct_records e ct_row_seq; testar
   com dados sintéticos, em um banco separado.
3. Integrar a interface da demonstração, autenticação, cotação, vitrine,
   assistência, financeiro e recibos aos endpoints reais; testar perfil de
   administrador e funcionário e conversões do Google Ads.
4. Testar vendas simultâneas do mesmo aparelho, saldo de produtos, valores de
   pagamento, repetição de uma solicitação, histórico e estorno.
5. Liberar inicialmente apenas em homologação e comparar contagens e totais
   sem exportar dados pessoais.
6. Preparar reversão antes da produção. Desabilitar o Caixa interrompe novas
   operações. A reversão de código para a main antiga, depois de gravar novos
   Caixas, não pode ser tratada como reversão de dados: o histórico agregado
   deve continuar disponível e reconciliado.
