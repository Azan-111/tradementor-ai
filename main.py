from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
import os
from typing import Optional
import groq
import google.generativeai as genai
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(title="TradeMentor AI")

# Initialize Clients
groq_client = None
if os.getenv("GROQ_API_KEY"):
    groq_client = groq.Groq(api_key=os.getenv("GROQ_API_KEY"))

genai.configure(api_key=os.getenv("GEMINI_API_KEY"))
model = genai.GenerativeModel('gemini-1.5-flash')

class AskRequest(BaseModel):
    prompt: str
    mode: str  # eli5, safety, pro
    risk: Optional[float] = 1.0
    has_stop_loss: Optional[bool] = True

@app.post("/ask")
async def ask(req: AskRequest):
    # Safety Checks
    if req.mode == "safety":
        if not req.has_stop_loss:
            return {
                "answer": "❌ WAIT! Trading without a stop loss is like playing cricket without a helmet! Trade blocked. 🛑\n\nEducational only. Not financial advice.",
                "blocked": True
            }
        if req.risk > 2:
            return {
                "answer": f"❌ Ouch! {req.risk}% risk? Calm down! Stay under 2% or you'll lose your wicket. Trade blocked! 🙅‍♂️\n\nEducational only. Not financial advice.",
                "blocked": True
            }

    # System Prompts
    prompts = {
        "eli5": "Explain trading using Pakistan cricket or Biryani metaphors. No jargon. End with: Educational only. Not financial advice.",
        "safety": "You are a safety-first trading mentor. End with: Educational only. Not financial advice.",
        "pro": "Follow a 4-step checklist: 1. Trend, 2. Levels, 3. Momentum, 4. Risk/Reward. NO buy/sell commands. End with: Educational only. Not financial advice."
    }
    
    system_instruction = prompts.get(req.mode, "Helpful trading mentor.")
    full_prompt = f"{system_instruction}\n\nUser: {req.prompt}"

    try:
        # Groq primary
        if groq_client:
            try:
                completion = groq_client.chat.completions.create(
                    model="llama-3.1-70b-versatile",
                    messages=[{"role": "user", "content": full_prompt}]
                )
                return {"answer": completion.choices[0].message.content}
            except Exception:
                pass # Fallback
        
        # Gemini fallback
        response = model.generate_content(full_prompt)
        return {"answer": response.text}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
