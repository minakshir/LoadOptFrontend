import { useNavigate } from 'react-router-dom';
import { Shield, Lock, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";

const PrivacyPolicy = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-gray-50 dark:from-mahindra-darkGray dark:to-mahindra-darkGray/95">
      {/* Navigation */}
      <nav className="bg-white dark:bg-mahindra-darkGray border-b border-gray-200 dark:border-mahindra-darkGray/60 fixed w-full z-10 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <img 
                src="/Mahinda Logistics.png" 
                alt="Mahindra Logistics" 
                className="h-10 w-auto"
                onClick={() => navigate('/')}
                style={{ cursor: 'pointer' }}
              />
            </div>
            <div className="flex items-center space-x-4">
              <Button 
                variant="ghost" 
                onClick={() => navigate('/cargo-optimizer')}
                className="text-mahindra-darkGray dark:text-white hover:bg-gray-100 dark:hover:bg-mahindra-darkGray/80"
              >
                Cargo Optimizer
              </Button>
              <Button 
                variant="ghost" 
                onClick={() => navigate('/route-planner')}
                className="text-mahindra-darkGray dark:text-white hover:bg-gray-100 dark:hover:bg-mahindra-darkGray/80"
              >
                Route Planner
              </Button>
              <Button 
                className="bg-mahindra-red hover:bg-mahindra-red/90 text-white"
                onClick={() => navigate('/')}
              >
                Home
              </Button>
            </div>
          </div>
        </div>
      </nav>

      {/* Header Section */}
      <section className="pt-32 pb-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="text-center">
          <div className="inline-flex justify-center items-center p-3 bg-mahindra-red/10 dark:bg-mahindra-red/5 rounded-full mb-6">
            <Shield className="h-8 w-8 text-mahindra-red" />
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-mahindra-darkGray dark:text-white mb-6">
            Privacy Policy
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto">
            At Mahindra Logistics, we are committed to protecting your privacy and ensuring the security of your personal information.
          </p>
        </div>
      </section>

      {/* Privacy Policy Content */}
      <section className="py-12 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto">
        <div className="bg-white dark:bg-mahindra-darkGray/80 rounded-xl p-8 shadow-lg border border-gray-200 dark:border-mahindra-darkGray/60">
          <div className="prose prose-lg max-w-none dark:prose-invert prose-headings:text-mahindra-darkGray dark:prose-headings:text-white prose-a:text-mahindra-red">
            <div className="flex items-center gap-2 mb-8">
              <FileText className="h-6 w-6 text-mahindra-red" />
              <p className="text-sm text-gray-500 dark:text-gray-400">Last Updated: June 1, 2025</p>
            </div>
            
            <h2>Introduction</h2>
            <p>
              This Privacy Policy describes how Mahindra Logistics ("we", "our", or "us") collects, uses, and discloses your 
              personal information when you visit our website, use our services, or interact with us in any way.
            </p>

            <h2>Information We Collect</h2>
            <p>We may collect the following types of information:</p>
            <ul>
              <li>
                <strong>Personal Information:</strong> Name, email address, phone number, company name, and other contact details 
                you provide when you register for an account, request a demo, or contact us.
              </li>
              <li>
                <strong>Usage Information:</strong> Information about how you use our website and services, including IP address, 
                browser type, device information, pages visited, and time spent on our website.
              </li>
              <li>
                <strong>Location Information:</strong> When you use our logistics services, we may collect location information 
                to provide accurate delivery estimates and route optimization.
              </li>
              <li>
                <strong>Business Information:</strong> Information about your shipping and logistics needs, including cargo details, 
                delivery requirements, and preferences.
              </li>
            </ul>

            <h2>How We Use Your Information</h2>
            <p>We use the information we collect to:</p>
            <ul>
              <li>Provide, maintain, and improve our services</li>
              <li>Process and fulfill your requests for our logistics solutions</li>
              <li>Communicate with you about our services, updates, and promotional offers</li>
              <li>Analyze usage patterns to enhance user experience</li>
              <li>Ensure the security and integrity of our services</li>
              <li>Comply with legal obligations and enforce our terms and policies</li>
            </ul>

            <h2>Information Sharing and Disclosure</h2>
            <p>
              We may share your information with third parties in the following circumstances:
            </p>
            <ul>
              <li>
                <strong>Service Providers:</strong> We may share your information with third-party service providers who help us 
                deliver our services, such as payment processors, data analytics providers, and customer support services.
              </li>
              <li>
                <strong>Business Partners:</strong> We may share information with our business partners to offer you certain 
                products, services, or promotions.
              </li>
              <li>
                <strong>Legal Requirements:</strong> We may disclose your information if required by law, such as in response 
                to a court order, subpoena, or other legal request.
              </li>
            </ul>

            <h2>Data Security</h2>
            <p>
              We implement appropriate technical and organizational measures to protect your personal information against 
              unauthorized access, accidental loss, destruction, or damage. However, no method of transmission over the internet 
              or electronic storage is 100% secure, and we cannot guarantee absolute security.
            </p>

            <h2>Your Rights and Choices</h2>
            <p>
              Depending on your location, you may have certain rights regarding your personal information, including:
            </p>
            <ul>
              <li>The right to access and receive a copy of your personal information</li>
              <li>The right to correct or update your personal information</li>
              <li>The right to request deletion of your personal information</li>
              <li>The right to restrict or object to processing of your personal information</li>
              <li>The right to data portability</li>
            </ul>
            <p>
              To exercise these rights, please contact us using the information provided in the "Contact Us" section below.
            </p>

            <h2>Cookies and Tracking Technologies</h2>
            <p>
              We use cookies and similar tracking technologies to collect information about your browsing activities on our website. 
              You can control cookies through your browser settings and other tools.
            </p>

            <h2>International Data Transfers</h2>
            <p>
              Your information may be transferred to and processed in countries other than the country in which you are resident. 
              These countries may have data protection laws that are different from those in your country. We take appropriate 
              safeguards to ensure that your personal information remains protected in accordance with this Privacy Policy.
            </p>

            <h2>Changes to This Privacy Policy</h2>
            <p>
              We may update this Privacy Policy from time to time. We will notify you of any changes by posting the new Privacy 
              Policy on this page and updating the "Last Updated" date at the top.
            </p>

            <h2>Contact Us</h2>
            <p>
              If you have any questions or concerns about this Privacy Policy or our privacy practices, please contact us at:
            </p>
            <div className="flex items-start gap-2">
              <Lock className="h-5 w-5 text-mahindra-red mt-1" />
              <div>
                <p className="m-0">Privacy Officer</p>
                <p className="m-0">Mahindra Logistics</p>
                <p className="m-0">Email: privacy@mahindralogistics.com</p>
                <p className="m-0">Phone: +91 22 2871 5500</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white dark:bg-mahindra-darkGray border-t border-gray-200 dark:border-mahindra-darkGray/60 py-12 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div className="flex items-center mb-6 md:mb-0">
              <img 
                src="/Mahinda Logistics.png" 
                alt="Mahindra Logistics" 
                className="h-10 w-auto mr-4"
              />
              <p className="text-gray-600 dark:text-gray-300">
                © {new Date().getFullYear()} Mahindra Logistics. All rights reserved.
              </p>
            </div>
            <div className="flex space-x-6">
              <Button 
                variant="ghost" 
                className="text-gray-600 dark:text-gray-300 hover:text-mahindra-red"
                onClick={() => navigate('/about-us')}
              >
                About Us
              </Button>
              <Button 
                variant="ghost" 
                className="text-gray-600 dark:text-gray-300 hover:text-mahindra-red"
                onClick={() => navigate('/contact')}
              >
                Contact
              </Button>
              <Button 
                variant="ghost" 
                className="text-gray-600 dark:text-gray-300 hover:text-mahindra-red"
                onClick={() => navigate('/privacy-policy')}
              >
                Privacy Policy
              </Button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default PrivacyPolicy;
