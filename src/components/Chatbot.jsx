import { useState } from "react";
import "../styles/Chatbot.css";
import ReactMarkdown from "react-markdown";

const Chatbot = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [message, setMessage] = useState("");
    const [messages, setMessages] = useState([
        {
            sender: "bot",
            text: "Hi! Welcome to Birch Restaurant. How can I help you today?"
        }
    ]);
    const [loading, setLoading] = useState(false);

    const sendMessage = async (e) => {
        e.preventDefault();

        if (!message.trim() || loading) {
            return;
        }

        const userMessage = message.trim();

        setMessages((prev) => [
            ...prev,
            { sender: "user", text: userMessage }
        ]);

        setMessage("");
        setLoading(true);

        try {
            const response = await fetch("http://localhost:5000/api/chatbot", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ message: userMessage })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Something went wrong.");
            }

            setMessages((prev) => [
                ...prev,
                { sender: "bot", text: data.reply }
            ]);
        } catch (error) {
            setMessages((prev) => [
                ...prev,
                {
                    sender: "bot",
                    text: "Sorry, I couldn't respond right now. Please try again."
                }
            ]);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="chatbotContainer">
            {isOpen && (
                <div className="chatbotWindow">
                    <div className="chatbotHeader">
                        <div>
                            <h3>Birch Assistant</h3>
                            <p>How can I help you?</p>
                        </div>

                        <button onClick={() => setIsOpen(false)}>
                            &times;
                        </button>
                    </div>

                    <div className="chatbotMessages">
                        {messages.map((item, index) => (
                            <div
                                key={index}
                                className={`chatMessage ${item.sender}`}
                            >
                                <ReactMarkdown>
                                    {item.text}
                                </ReactMarkdown>
                            </div>
                        ))}

                        {loading && (
                            <div className="chatMessage bot">
                                Typing...
                            </div>
                        )}
                    </div>

                    <form className="chatbotInput" onSubmit={sendMessage}>
                        <input
                            type="text"
                            placeholder="Ask about our menu..."
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                        />

                        <button type="submit" disabled={loading}>
                            Send
                        </button>
                    </form>
                </div>
            )}

            <button
                className="chatbotToggle"
                onClick={() => setIsOpen(!isOpen)}
            >
                <i className="bi bi-chat-dots-fill"></i>
            </button>
        </div>
    );
};

export default Chatbot;
