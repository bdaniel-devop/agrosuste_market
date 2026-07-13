import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Shield } from 'lucide-react';

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <div className="mb-10">
    <h2 className="text-[18px] font-bold text-[#1B5E20] mb-3 font-poppins">{title}</h2>
    <div className="text-[14px] text-[#4A4A4A] leading-[1.85] space-y-3 font-inter">{children}</div>
  </div>
);

const PoliticaPrivacidade: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#F7FAF7]">
      {/* Cabeçalho */}
      <div className="bg-gradient-to-br from-[#1B5E20] to-[#2E7D32] text-white py-14 px-6">
        <div className="max-w-3xl mx-auto">
          <Link to="/" className="inline-flex items-center gap-2 text-white/70 hover:text-white text-[13px] font-medium mb-8 transition-colors">
            <ArrowLeft size={16} /> Voltar ao início
          </Link>
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 bg-white/15 rounded-2xl flex items-center justify-center">
              <Shield size={24} className="text-white" />
            </div>
            <div>
              <p className="text-white/60 text-[12px] uppercase tracking-widest font-inter">Documento Legal</p>
              <h1 className="text-[28px] md:text-[34px] font-bold font-poppins leading-tight">Política de Privacidade</h1>
            </div>
          </div>
          <p className="text-white/60 text-[13px] font-inter">Última actualização: Julho de 2025 · Versão 1.0</p>
        </div>
      </div>

      {/* Conteúdo */}
      <div className="max-w-3xl mx-auto px-6 py-14">

        <div className="bg-blue-50 border border-blue-200 rounded-xl p-5 mb-10 text-[13px] text-blue-800 font-inter leading-relaxed">
          <strong>O seu direito à privacidade é importante para nós.</strong> Esta política explica de forma clara quais dados recolhemos, como os usamos e quais os seus direitos enquanto titular dos dados.
        </div>

        <Section title="1. Responsável pelo Tratamento de Dados">
          <p>A <strong>AgroSuste</strong>, plataforma digital de comércio agrícola operada em Moçambique, é a responsável pelo tratamento dos dados pessoais recolhidos através da plataforma.</p>
          <p>Contacto do responsável: <span className="text-[#2E7D32] font-medium">renio.mole@agrosuste.org</span></p>
        </Section>

        <Section title="2. Dados Pessoais que Recolhemos">
          <p>Recolhemos os seguintes dados quando utiliza a plataforma AgroSuste:</p>

          <div className="bg-white border border-gray-100 rounded-xl p-5 space-y-4">
            <div>
              <p className="font-semibold text-[#1C1C1C] mb-1.5">Dados de Identificação</p>
              <p className="text-[#6D6D6D]">Nome completo, email, número de celular, fotografia de perfil (opcional), número de identificação (BI/NUIT).</p>
            </div>
            <div className="border-t border-gray-50 pt-4">
              <p className="font-semibold text-[#1C1C1C] mb-1.5">Dados de Localização</p>
              <p className="text-[#6D6D6D]">País, província, distrito, posto administrativo e localidade/bairro, para adequar os serviços à sua região.</p>
            </div>
            <div className="border-t border-gray-50 pt-4">
              <p className="font-semibold text-[#1C1C1C] mb-1.5">Dados Comerciais</p>
              <p className="text-[#6D6D6D]">Tipo de entidade, nome comercial, documentos legais (alvará, estatuto), categorias de produtos e histórico de transacções.</p>
            </div>
            <div className="border-t border-gray-50 pt-4">
              <p className="font-semibold text-[#1C1C1C] mb-1.5">Dados de Utilização</p>
              <p className="text-[#6D6D6D]">Endereço IP, tipo de dispositivo, browser, páginas visitadas, horário de acesso e interacções com a plataforma.</p>
            </div>
            <div className="border-t border-gray-50 pt-4">
              <p className="font-semibold text-[#1C1C1C] mb-1.5">Dados de Pagamento</p>
              <p className="text-[#6D6D6D]">Número de telefone associado a carteiras móveis (M-Pesa, e-Mola, Mkesh). Não armazenamos PINs, senhas bancárias ou dados de cartões.</p>
            </div>
          </div>
        </Section>

        <Section title="3. Finalidade do Tratamento de Dados">
          <p>Os seus dados são utilizados para:</p>
          <ul className="list-disc list-inside space-y-1.5 ml-2">
            <li>Criar e gerir a sua conta de utilizador;</li>
            <li>Processar transacções e pagamentos;</li>
            <li>Facilitar a comunicação entre compradores, vendedores e transportadores;</li>
            <li>Enviar notificações relevantes sobre a sua conta e encomendas;</li>
            <li>Melhorar a plataforma com base nos padrões de utilização;</li>
            <li>Prevenir fraudes e garantir a segurança da plataforma;</li>
            <li>Cumprir obrigações legais e regulatórias aplicáveis em Moçambique;</li>
            <li>Enviar comunicações de marketing (apenas com o seu consentimento expresso).</li>
          </ul>
        </Section>

        <Section title="4. Base Legal para o Tratamento">
          <p>O tratamento dos seus dados baseia-se em:</p>
          <ul className="list-disc list-inside space-y-1.5 ml-2">
            <li><strong>Execução de contrato</strong> — para fornecer os serviços da plataforma que solicitou;</li>
            <li><strong>Consentimento</strong> — para comunicações de marketing e dados opcionais;</li>
            <li><strong>Obrigação legal</strong> — para cumprimento de exigências fiscais e regulatórias;</li>
            <li><strong>Interesse legítimo</strong> — para prevenção de fraudes e melhoria contínua do serviço.</li>
          </ul>
        </Section>

        <Section title="5. Partilha de Dados com Terceiros">
          <p>Os seus dados pessoais podem ser partilhados com:</p>
          <ul className="list-disc list-inside space-y-1.5 ml-2">
            <li><strong>Parceiros de pagamento</strong> (PaysGator, Vodacom M-Pesa, Movitel e-Mola, Mcel Mkesh) — para processamento de transacções;</li>
            <li><strong>Transportadores registados</strong> — dados de contacto e entrega necessários para a logística;</li>
            <li><strong>Fornecedores de infraestrutura</strong> (Supabase, Hostinger) — para armazenamento seguro de dados;</li>
            <li><strong>Autoridades competentes</strong> — quando exigido por lei ou por ordem judicial.</li>
          </ul>
          <p>Não vendemos nem partilhamos os seus dados para fins publicitários com terceiros não relacionados com os serviços da plataforma.</p>
        </Section>

        <Section title="6. Retenção de Dados">
          <p><strong>6.1</strong> Os seus dados são conservados enquanto a sua conta estiver activa ou pelo período necessário para cumprir as finalidades descritas nesta política.</p>
          <p><strong>6.2</strong> Após o encerramento da conta, os dados são anonimizados ou eliminados num prazo máximo de 90 dias, excepto quando a retenção seja exigida por lei (ex: registos fiscais, que podem ser mantidos por até 5 anos).</p>
        </Section>

        <Section title="7. Segurança dos Dados">
          <p>Implementamos medidas técnicas e organizacionais para proteger os seus dados, incluindo:</p>
          <ul className="list-disc list-inside space-y-1.5 ml-2">
            <li>Encriptação em trânsito (HTTPS/TLS) e em repouso;</li>
            <li>Autenticação segura com controlo de acesso por perfis;</li>
            <li>Monitorização contínua de acessos e actividades suspeitas;</li>
            <li>Limitação de acesso interno apenas a pessoal autorizado.</li>
          </ul>
          <p>Apesar das medidas implementadas, nenhum sistema é 100% infalível. Em caso de violação de dados que afecte os seus direitos, será notificado nos termos legais aplicáveis.</p>
        </Section>

        <Section title="8. Os Seus Direitos">
          <p>Enquanto titular dos dados, tem os seguintes direitos:</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { icon: '👁️', title: 'Acesso', desc: 'Saber quais dados temos sobre si.' },
              { icon: '✏️', title: 'Rectificação', desc: 'Corrigir dados incorrectos ou desactualizados.' },
              { icon: '🗑️', title: 'Eliminação', desc: 'Solicitar a remoção dos seus dados (direito ao esquecimento).' },
              { icon: '📦', title: 'Portabilidade', desc: 'Receber os seus dados num formato estruturado.' },
              { icon: '⛔', title: 'Oposição', desc: 'Opor-se a determinados tratamentos, como marketing.' },
              { icon: '⏸️', title: 'Limitação', desc: 'Solicitar a suspensão do tratamento em certos casos.' },
            ].map(r => (
              <div key={r.title} className="bg-white border border-gray-100 rounded-xl p-4 flex gap-3 items-start">
                <span className="text-xl shrink-0">{r.icon}</span>
                <div>
                  <p className="font-semibold text-[#1C1C1C] text-[13px]">{r.title}</p>
                  <p className="text-[#6D6D6D] text-[12px] mt-0.5">{r.desc}</p>
                </div>
              </div>
            ))}
          </div>
          <p className="mt-4">Para exercer qualquer um destes direitos, contacte-nos em <span className="text-[#2E7D32] font-medium">renio.mole@agrosuste.org</span>. Responderemos no prazo máximo de 30 dias.</p>
        </Section>

        <Section title="9. Cookies e Tecnologias Semelhantes">
          <p><strong>9.1</strong> A plataforma utiliza cookies e tecnologias semelhantes para garantir o funcionamento correcto, recordar as suas preferências e analisar padrões de utilização.</p>
          <p><strong>9.2</strong> Pode configurar o seu browser para recusar cookies, mas algumas funcionalidades da plataforma podem ficar limitadas.</p>
          <p><strong>9.3</strong> Não utilizamos cookies de rastreamento de terceiros para publicidade.</p>
        </Section>

        <Section title="10. Transferências Internacionais de Dados">
          <p>Os seus dados podem ser processados em servidores localizados fora de Moçambique (nomeadamente nos servidores da Supabase na União Europeia e nos EUA). Nestes casos, garantimos que as transferências são feitas com salvaguardas adequadas de protecção de dados.</p>
        </Section>

        <Section title="11. Menores de Idade">
          <p>A plataforma AgroSuste não é dirigida a menores de 18 anos. Não recolhemos intencionalmente dados de menores. Se tiver conhecimento de que um menor forneceu dados pessoais sem autorização parental, contacte-nos imediatamente para remoção.</p>
        </Section>

        <Section title="12. Alterações a Esta Política">
          <p>Esta Política de Privacidade pode ser actualizada periodicamente. Alterações significativas serão notificadas através da plataforma ou por email com antecedência mínima de 15 dias. Recomendamos que reveja esta política regularmente.</p>
        </Section>

        <Section title="13. Contacto e Reclamações">
          <p>Para questões sobre privacidade ou para exercer os seus direitos:</p>
          <ul className="list-disc list-inside space-y-1.5 ml-2">
            <li>Email: <span className="text-[#2E7D32] font-medium">renio.mole@agrosuste.org</span></li>
            <li>Telefone: <span className="text-[#2E7D32] font-medium">+258 84 764 8242</span></li>
          </ul>
          <p>Se considerar que os seus direitos não foram respeitados, tem o direito de apresentar reclamação à autoridade competente de protecção de dados em Moçambique.</p>
        </Section>

        <div className="border-t border-gray-200 pt-8 mt-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-[12px] text-gray-400 font-inter">© 2025 AgroSuste · Todos os direitos reservados</p>
          <Link
            to="/termos-de-uso"
            className="text-[13px] text-[#2E7D32] font-semibold hover:underline font-inter"
          >
            Ver Termos de Uso →
          </Link>
        </div>
      </div>
    </div>
  );
};

export default PoliticaPrivacidade;
