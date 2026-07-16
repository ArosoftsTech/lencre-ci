import { Response } from 'express';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { AuthRequest } from '../../middleware/auth';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

export const generateSummary = async (req: AuthRequest, res: Response) => {
  try {
    const { content } = req.body;
    if (!content) return res.status(400).json({ error: 'Le contenu est requis.' });

    if (!process.env.GEMINI_API_KEY) {
      // Mode démo si pas de clé
      return res.json({ 
        summary: "Ceci est un résumé de démo car la clé API Gemini n'est pas configurée. Le contenu reçu fait " + content.length + " caractères." 
      });
    }

    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    const prompt = `Résume l'article suivant de manière concise et captivante pour un lecteur de presse en ligne (maximum 3 phrases) :\n\n${content}`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    res.json({ summary: text });
  } catch (error: any) {
    console.error('AI Summary error:', error);
    res.status(500).json({ error: 'Erreur lors de la génération du résumé : ' + error.message });
  }
};

export const generateSEO = async (req: AuthRequest, res: Response) => {
  try {
    const { title, content } = req.body;
    if (!title || !content) return res.status(400).json({ error: 'Le titre et le contenu sont requis.' });

    if (!process.env.GEMINI_API_KEY) {
      return res.json({
        meta_title: title + " | Lencre.ci",
        meta_description: "Résumé automatique de démo pour SEO.",
        meta_keywords: "news, cote d'ivoire, lencre"
      });
    }

    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    const prompt = `Voici un article intitulé "${title}". 
    Génère les données SEO suivantes au format JSON : 
    - meta_title (maximum 60 caractères)
    - meta_description (maximum 160 caractères, accrocheur)
    - meta_keywords (liste de 5 mots-clés séparés par des virgules)
    
    Contenu de l'article :
    ${content.substring(0, 3000)}`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    let text = response.text();
    
    // Nettoyage si le modèle renvoie des markdown code blocks
    text = text.replace(/```json/g, '').replace(/```/g, '').trim();
    
    const seoData = JSON.parse(text);
    res.json(seoData);
  } catch (error: any) {
    console.error('AI SEO error:', error);
    res.status(500).json({ error: 'Erreur lors de la génération du SEO : ' + error.message });
  }
};
