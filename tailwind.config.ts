
import type { Config } from "tailwindcss";

export default {
	darkMode: ["class"],
	content: [
		"./pages/**/*.{ts,tsx}",
		"./components/**/*.{ts,tsx}",
		"./app/**/*.{ts,tsx}",
		"./src/**/*.{ts,tsx,jsx}",
	],
	prefix: "",
	theme: {
		container: {
			center: true,
			padding: '2rem',
			screens: {
				'2xl': '1400px'
			}
		},
		extend: {
			colors: {
				border: 'hsl(var(--border))',
				input: 'hsl(var(--input))',
				ring: 'hsl(var(--ring))',
				background: 'hsl(var(--background))',
				foreground: 'hsl(var(--foreground))',
				primary: {
					DEFAULT: '#e61d2f', // Mahindra Logistics red
					foreground: 'white'
				},
				secondary: {
					DEFAULT: '#4a4a49', // Mahindra Logistics dark gray
					foreground: 'white'
				},
				destructive: {
					DEFAULT: 'hsl(var(--destructive))',
					foreground: 'hsl(var(--destructive-foreground))'
				},
				muted: {
					DEFAULT: '#f5f5f5', // Light gray
					foreground: '#4a4a49' // Dark gray for text
				},
				accent: {
					DEFAULT: '#e0e0e0', // Accent light gray
					foreground: '#4a4a49' // Dark gray for text
				},
				popover: {
					DEFAULT: 'hsl(var(--popover))',
					foreground: 'hsl(var(--popover-foreground))'
				},
				card: {
					DEFAULT: 'white',
					foreground: '#4a4a49' // Dark gray for text
				},
				sidebar: {
					DEFAULT: '#4a4a49', // Dark gray
					foreground: 'white',
					primary: '#e61d2f', // Red
					'primary-foreground': 'white',
					accent: '#e0e0e0',
					'accent-foreground': '#4a4a49',
					border: 'rgba(255,255,255,0.1)',
					ring: '#e61d2f'
				},
				// Mahindra Logistics color palette
				mahindra: {
					red: '#e61d2f',
					darkGray: '#4a4a49',
					lightGray: '#f5f5f5',
					mediumGray: '#e0e0e0',
					white: '#ffffff',
					success: '#2e7d32',
					warning: '#ff9800',
					info: '#607d8b'
				},
				cargo: {
					light: '#3182ce',
					medium: '#38a169',
					heavy: '#e53e3e',
					fragile: '#d69e2e',
					normal: '#718096'
				}
			},
			borderRadius: {
				lg: 'var(--radius)',
				md: 'calc(var(--radius) - 2px)',
				sm: 'calc(var(--radius) - 4px)'
			},
			keyframes: {
				'accordion-down': {
					from: {
						height: '0'
					},
					to: {
						height: 'var(--radix-accordion-content-height)'
					}
				},
				'accordion-up': {
					from: {
						height: 'var(--radix-accordion-content-height)'
					},
					to: {
						height: '0'
					}
				},
				'fade-in': {
					'0%': { opacity: '0', transform: 'translateY(10px)' },
					'100%': { opacity: '1', transform: 'translateY(0)' }
				},
				'spin-slow': {
					'0%': { transform: 'rotate(0deg)' },
					'100%': { transform: 'rotate(360deg)' }
				},
				'pulse-gentle': {
					'0%, 100%': { opacity: '1' },
					'50%': { opacity: '0.7' }
				}
			},
			animation: {
				'accordion-down': 'accordion-down 0.2s ease-out',
				'accordion-up': 'accordion-up 0.2s ease-out',
				'fade-in': 'fade-in 0.3s ease-out',
				'spin-slow': 'spin-slow 3s linear infinite',
				'pulse-gentle': 'pulse-gentle 3s infinite ease-in-out'
			}
		}
	},
	plugins: [require("tailwindcss-animate")],
} satisfies Config;
