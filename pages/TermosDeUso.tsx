import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, FileText } from 'lucide-react';

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <div className="mb-10">
    <h2 className="text-[18px] font-bold text-[#1B5E20] mb-3 font-poppins">{title}</h2>
    <div className="text-[14px] text-[#4A4A4A] leading-[1.85] space-y-3 font-inter">{children}</div>
  </div>
);

const TermosDeUso: React.FC = () => {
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
              <FileText size={24} className="text-white" />
            </div>
            <div>
              <p className="text-white/60 text-[12px] uppercase tracking-widest font-inter">Documento Legal</p>
              <h1 className="text-[28px] md:text-[34px] font-bold font-poppins leading-tight">Termos de Uso</h1>
            </div>
          </div>
          <p className="text-white/60 text-[13px] font-inter">Última actualização: Julho de 2025 · Versão 1.0</p>
        </div>
      </div>

      {/* Conteúdo */}
      <div className="max-w-3xl mx-auto px-6 py-14">

        <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 mb-10 text-[13px] text-amber-800 font-inter leading-relaxed">
          <strong>Leia atentamente.</strong> Ao criar uma conta ou utilizar a plataforma AgroSuste, confirma que leu, compreendeu e aceita estes Termos de Uso na íntegra. Caso não concorde, não deverá utilizar os nossos serviços.
        </div>

        <Section title="1. Identificação da Plataforma">
          <p>A <strong>AgroSuste</strong> é uma plataforma digital de comércio agrícola, desenvolvida e operada em Moçambique, com o propósito de conectar produtores agrícolas, compradores, transportadores, extensionistas e parceiros estratégicos no ecossistema agroalimentar nacional.</p>
          <p>A plataforma é acessível através do endereço web oficial e das aplicações móveis associadas.</p>
        </Section>

        <Section title="2. Aceitação dos Termos">
          <p>O acesso e uso da plataforma AgroSuste está condicionado à aceitação integral destes Termos de Uso. Ao registar-se, aceder ou utilizar qualquer funcionalidade da plataforma, o utilizador declara expressamente concordar com as condições aqui estabelecidas.</p>
          <p>Estes termos aplicam-se a todos os perfis de utilizadores: produtores, compradores, transportadores, extensionistas e parceiros estratégicos.</p>
        </Section>

        <Section title="3. Cadastro e Conta de Utilizador">
          <p><strong>3.1</strong> Para aceder às funcionalidades completas da plataforma, o utilizador deve criar uma conta fornecendo informações verdadeiras, actualizadas e completas.</p>
          <p><strong>3.2</strong> É da responsabilidade exclusiva do utilizador manter a confidencialidade das suas credenciais de acesso (email/número de celular e senha).</p>
          <p><strong>3.3</strong> Cada pessoa singular ou colectiva pode registar apenas uma conta. A criação de contas duplicadas ou com informações falsas pode resultar na suspensão imediata sem aviso prévio.</p>
          <p><strong>3.4</strong> A AgroSuste reserva-se o direito de aprovar, suspender ou cancelar contas que violem estes termos ou que representem risco para a comunidade da plataforma.</p>
          <p><strong>3.5</strong> Empresas, cooperativas e associações devem fornecer documentação legal válida (NUIT, alvará, estatuto) para activação completa da conta.</p>
        </Section>

        <Section title="4. Responsabilidades do Utilizador">
          <p>O utilizador compromete-se a:</p>
          <ul className="list-disc list-inside space-y-1.5 ml-2">
            <li>Fornecer apenas informações verídicas sobre si e sobre os produtos/serviços que publica;</li>
            <li>Não publicar produtos falsificados, ilegais, perigosos ou proibidos pela legislação moçambicana;</li>
            <li>Respeitar os demais utilizadores da plataforma, abstendo-se de comportamentos abusivos, fraudulentos ou enganosos;</li>
            <li>Cumprir as obrigações fiscais e legais decorrentes das transacções realizadas;</li>
            <li>Não utilizar a plataforma para fins ilegais ou que violem direitos de terceiros;</li>
            <li>Notificar imediatamente a AgroSuste em caso de uso não autorizado da sua conta.</li>
          </ul>
        </Section>

        <Section title="5. Publicação de Produtos e Serviços">
          <p><strong>5.1</strong> Os produtores são responsáveis pela exactidão das informações dos produtos publicados, incluindo descrição, preço, quantidade disponível, localização e estado fitossanitário.</p>
          <p><strong>5.2</strong> A AgroSuste não garante a qualidade, segurança ou legalidade dos produtos listados pelos produtores, mas reserva-se o direito de remover listagens que violem as suas políticas.</p>
          <p><strong>5.3</strong> É proibida a publicação de produtos sujeitos a restrições legais sem as devidas licenças ou autorizações.</p>
        </Section>

        <Section title="6. Transacções, Pagamentos e Comissões">
          <p><strong>6.1</strong> As transacções entre compradores e vendedores são facilitadas pela plataforma AgroSuste através dos métodos de pagamento disponíveis (M-Pesa, e-Mola, Mkesh, transferência bancária).</p>
          <p><strong>6.2</strong> A AgroSuste cobra uma comissão sobre as transacções realizadas, conforme as taxas publicadas na plataforma e que podem ser actualizadas com aviso prévio de 15 dias.</p>
          <p><strong>6.3</strong> Os pagamentos são processados por parceiros de pagamento certificados. A AgroSuste não armazena dados bancários ou de cartões de crédito.</p>
          <p><strong>6.4</strong> Em caso de falha técnica nos sistemas de pagamento, a AgroSuste não é responsável por perdas financeiras decorrentes, mas envidará todos os esforços para resolução em tempo útil.</p>
        </Section>

        <Section title="7. Entrega e Logística">
          <p><strong>7.1</strong> A AgroSuste pode facilitar a ligação entre vendedores e transportadores registados na plataforma, mas não assume responsabilidade directa pela entrega dos produtos.</p>
          <p><strong>7.2</strong> Os prazos, condições e custos de entrega são acordados directamente entre as partes envolvidas (vendedor, transportador e comprador).</p>
          <p><strong>7.3</strong> Em caso de danos, extravios ou não-entrega, a resolução do litígio é da responsabilidade das partes envolvidas, podendo a AgroSuste mediar quando solicitada.</p>
        </Section>

        <Section title="8. Propriedade Intelectual">
          <p><strong>8.1</strong> Todo o conteúdo da plataforma AgroSuste — incluindo logótipos, design, textos, imagens e software — é propriedade da AgroSuste e está protegido pela legislação moçambicana de propriedade intelectual.</p>
          <p><strong>8.2</strong> O utilizador conserva a propriedade das fotografias e descrições que publica, mas concede à AgroSuste uma licença não exclusiva para exibir, reproduzir e promover esse conteúdo na plataforma.</p>
          <p><strong>8.3</strong> É proibida a reprodução, cópia ou distribuição do conteúdo da plataforma sem autorização expressa por escrito.</p>
        </Section>

        <Section title="9. Limitação de Responsabilidade">
          <p>A AgroSuste não se responsabiliza por:</p>
          <ul className="list-disc list-inside space-y-1.5 ml-2">
            <li>Danos directos ou indirectos resultantes do uso ou impossibilidade de uso da plataforma;</li>
            <li>Disputas entre utilizadores decorrentes de transacções comerciais;</li>
            <li>Informações incorrectas fornecidas por produtores ou outros utilizadores;</li>
            <li>Interrupções de serviço por causas de força maior (falhas de electricidade, desastres naturais, etc.);</li>
            <li>Atrasos ou falhas nos sistemas de pagamento de terceiros.</li>
          </ul>
        </Section>

        <Section title="10. Suspensão e Encerramento de Conta">
          <p>A AgroSuste reserva-se o direito de suspender ou encerrar contas, com ou sem aviso prévio, em caso de:</p>
          <ul className="list-disc list-inside space-y-1.5 ml-2">
            <li>Violação destes Termos de Uso;</li>
            <li>Actividades fraudulentas ou suspeitas;</li>
            <li>Publicação de conteúdo ilegal ou prejudicial;</li>
            <li>Solicitação das autoridades competentes.</li>
          </ul>
          <p>O utilizador pode solicitar o encerramento da sua conta a qualquer momento através do contacto de suporte.</p>
        </Section>

        <Section title="11. Alterações aos Termos">
          <p>A AgroSuste pode actualizar estes Termos de Uso a qualquer momento. As alterações substanciais serão comunicadas com antecedência mínima de 15 dias através da plataforma ou por email. O uso continuado após a entrada em vigor das alterações implica a aceitação dos novos termos.</p>
        </Section>

        <Section title="12. Lei Aplicável e Foro Competente">
          <p>Estes Termos de Uso são regidos pela legislação da República de Moçambique. Qualquer litígio decorrente do uso da plataforma será submetido ao tribunal competente da cidade de Maputo, salvo acordo em contrário entre as partes.</p>
        </Section>

        <Section title="13. Contacto">
          <p>Para questões relacionadas com estes Termos de Uso, contacte-nos através de:</p>
          <ul className="list-disc list-inside space-y-1.5 ml-2">
            <li>Email: <span className="text-[#2E7D32] font-medium">administration@agrosuste.org</span></li>
            <li>Telefone: <span className="text-[#2E7D32] font-medium">+258 84 764 8242</span></li>
          </ul>
        </Section>

        <div className="border-t border-gray-200 pt-8 mt-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-[12px] text-gray-400 font-inter">© 2025 AgroSuste · Todos os direitos reservados</p>
          <Link
            to="/politica-de-privacidade"
            className="text-[13px] text-[#2E7D32] font-semibold hover:underline font-inter"
          >
            Ver Política de Privacidade →
          </Link>
        </div>
      </div>
    </div>
  );
};

export default TermosDeUso;
