import { useNavigate } from 'react-router-dom';
import { Mail, Phone, MapPin, Send, Clock, Building } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { useState } from 'react';
import { useToast } from "@/components/ui/use-toast";

const Contact = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: ''
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // In a real app, you would send this data to your backend
    console.log('Form submitted:', formData);
    
    toast({
      title: "Message Sent",
      description: "Thank you for contacting us. We'll get back to you shortly.",
    });
    
    // Reset form
    setFormData({
      name: '',
      email: '',
      phone: '',
      subject: '',
      message: ''
    });
  };

  const contactInfo = [
    {
      icon: <Phone className="h-6 w-6 text-mahindra-red" />,
      title: "Phone",
      details: ["+91 22 2871 5500", "+91 22 2871 5555"]
    },
    {
      icon: <Mail className="h-6 w-6 text-mahindra-red" />,
      title: "Email",
      details: ["enquiries@mahindralogistics.com", "support@mahindralogistics.com"]
    },
    {
      icon: <MapPin className="h-6 w-6 text-mahindra-red" />,
      title: "Headquarters",
      details: ["Mahindra Towers, P. K. Kurne Chowk", "Worli, Mumbai - 400 018, India"]
    },
    {
      icon: <Clock className="h-6 w-6 text-mahindra-red" />,
      title: "Business Hours",
      details: ["Monday to Friday: 9:00 AM - 6:00 PM", "Saturday: 9:00 AM - 1:00 PM"]
    }
  ];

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

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="text-center">
          <h1 className="text-4xl font-bold tracking-tight text-mahindra-darkGray dark:text-white mb-6">
            Contact <span className="text-mahindra-red">Mahindra</span> Logistics
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto mb-12">
            We're here to help with all your logistics needs. Reach out to us with any questions or inquiries.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-12">
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-white dark:bg-mahindra-darkGray/80 rounded-xl p-8 shadow-lg border border-gray-200 dark:border-mahindra-darkGray/60">
              <div className="flex justify-center mb-8">
                <div className="bg-mahindra-red/10 dark:bg-mahindra-red/5 rounded-full p-4">
                  <Building className="h-10 w-10 text-mahindra-red" />
                </div>
              </div>
              <h2 className="text-2xl font-bold text-center text-mahindra-darkGray dark:text-white mb-6">
                Get In Touch
              </h2>
              
              <div className="space-y-6">
                {contactInfo.map((item, index) => (
                  <div key={index} className="flex items-start gap-4">
                    <div className="bg-mahindra-red/10 dark:bg-mahindra-red/5 rounded-full p-2 flex-shrink-0 mt-1">
                      {item.icon}
                    </div>
                    <div>
                      <h3 className="font-medium text-mahindra-darkGray dark:text-white">
                        {item.title}
                      </h3>
                      {item.details.map((detail, idx) => (
                        <p key={idx} className="text-gray-600 dark:text-gray-300">
                          {detail}
                        </p>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-2">
            <Card className="overflow-hidden border border-gray-200 dark:border-mahindra-darkGray/60 shadow-lg bg-white dark:bg-mahindra-darkGray/80">
              <CardContent className="p-8">
                <h2 className="text-2xl font-bold text-mahindra-darkGray dark:text-white mb-6">
                  Send Us a Message
                </h2>
                
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label htmlFor="name" className="text-sm font-medium text-mahindra-darkGray dark:text-gray-300">
                        Your Name <span className="text-mahindra-red">*</span>
                      </label>
                      <Input 
                        id="name"
                        name="name"
                        value={formData.name}
                        onChange={handleChange}
                        placeholder="John Doe"
                        required
                        className="border-gray-300 dark:border-mahindra-darkGray/60 focus:border-mahindra-red dark:focus:border-mahindra-red"
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <label htmlFor="email" className="text-sm font-medium text-mahindra-darkGray dark:text-gray-300">
                        Email Address <span className="text-mahindra-red">*</span>
                      </label>
                      <Input 
                        id="email"
                        name="email"
                        type="email"
                        value={formData.email}
                        onChange={handleChange}
                        placeholder="example@email.com"
                        required
                        className="border-gray-300 dark:border-mahindra-darkGray/60 focus:border-mahindra-red dark:focus:border-mahindra-red"
                      />
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label htmlFor="phone" className="text-sm font-medium text-mahindra-darkGray dark:text-gray-300">
                        Phone Number
                      </label>
                      <Input 
                        id="phone"
                        name="phone"
                        value={formData.phone}
                        onChange={handleChange}
                        placeholder="+91 98765 43210"
                        className="border-gray-300 dark:border-mahindra-darkGray/60 focus:border-mahindra-red dark:focus:border-mahindra-red"
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <label htmlFor="subject" className="text-sm font-medium text-mahindra-darkGray dark:text-gray-300">
                        Subject <span className="text-mahindra-red">*</span>
                      </label>
                      <Input 
                        id="subject"
                        name="subject"
                        value={formData.subject}
                        onChange={handleChange}
                        placeholder="Inquiry about logistics services"
                        required
                        className="border-gray-300 dark:border-mahindra-darkGray/60 focus:border-mahindra-red dark:focus:border-mahindra-red"
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <label htmlFor="message" className="text-sm font-medium text-mahindra-darkGray dark:text-gray-300">
                      Your Message <span className="text-mahindra-red">*</span>
                    </label>
                    <Textarea 
                      id="message"
                      name="message"
                      value={formData.message}
                      onChange={handleChange}
                      placeholder="How can we help you?"
                      required
                      className="min-h-[150px] border-gray-300 dark:border-mahindra-darkGray/60 focus:border-mahindra-red dark:focus:border-mahindra-red"
                    />
                  </div>
                  
                  <Button 
                    type="submit"
                    className="bg-mahindra-red hover:bg-mahindra-red/90 text-white px-8 py-6 text-lg w-full md:w-auto flex items-center justify-center gap-2"
                  >
                    Send Message <Send className="h-5 w-5" />
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Map Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="bg-white dark:bg-mahindra-darkGray/80 rounded-xl overflow-hidden shadow-lg border border-gray-200 dark:border-mahindra-darkGray/60">
          <div className="aspect-video w-full">
            {/* In a real app, you'd integrate with Google Maps or similar here */}
            <div className="w-full h-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center">
              <div className="text-center">
                <MapPin className="h-12 w-12 text-mahindra-red mx-auto mb-4" />
                <h3 className="text-xl font-bold text-mahindra-darkGray dark:text-white">Mahindra Logistics Headquarters</h3>
                <p className="text-gray-600 dark:text-gray-300">Mumbai, Maharashtra, India</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white dark:bg-mahindra-darkGray border-t border-gray-200 dark:border-mahindra-darkGray/60 py-12">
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

export default Contact;
