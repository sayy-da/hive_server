import { createTransport } from "nodemailer"
import { EMAIL_USER, EMAIL_PASS,APP_NAME } from "../constants/env"


const transporter = createTransport({
    service: "gmail",
    auth: {
        user: EMAIL_USER,
        pass: EMAIL_PASS
    }
})
export const sendMail = async (
    to: string,
    subject: string,
    text: string
): Promise<void> => {
    const message = {
        from: EMAIL_USER,
        to,
        subject,
        text,
        html: httpGenerator(subject, text),
    }

    await transporter.sendMail(message)
}

const httpGenerator = (subject: string, text: string) => {

    const isMultiLine = text.includes('\n');
    const isShortCode = text.length <= 10 && /^[A-Z0-9]+$/.test(text.trim());
    
    
    const formatText = (text: string): string => {
        
        const escapeHtml = (str: string): string => {
            return str
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#039;');
        };

        const acceptButtonRegex = /\[ACCEPT_INVITATION_BUTTON:([^\]]+)\]/g;
        const loginButtonRegex = /\[LOGIN_BUTTON:([^\]]+)\]/g;
        let hasButton = false;
        let buttonUrl = '';
        let buttonText = 'Accept Invitation';
     
        text = text.replace(acceptButtonRegex, (match, url) => {
            hasButton = true;
            buttonUrl = url;
            buttonText = 'Accept Invitation';
            return '[BUTTON_PLACEHOLDER]';
        });
   
        text = text.replace(loginButtonRegex, (match, url) => {
            hasButton = true;
            buttonUrl = url;
            buttonText = 'Log In to Workspace';
            return '[BUTTON_PLACEHOLDER]';
        });
        
      
        const lines = text.split('\n');
        const htmlParts: string[] = [];
        let inParagraph = false;
        
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            const trimmedLine = line.trim();
            
            if (trimmedLine.includes('[BUTTON_PLACEHOLDER]')) {
                if (inParagraph) {
                    htmlParts.push('</p>');
                    inParagraph = false;
                }
                const escapedUrl = escapeHtml(buttonUrl);
                const escapedButtonText = escapeHtml(buttonText);
                htmlParts.push(`
                    <table role="presentation" style="width: 100%; border-collapse: collapse; margin: 32px 0;">
                        <tr>
                            <td align="center">
                                <a href="${escapedUrl}" style="display: inline-block; padding: 14px 32px; background-color: #4F46E5; color: #ffffff; text-decoration: none; border-radius: 6px; font-size: 16px; font-weight: 600; text-align: center; box-shadow: 0 2px 4px rgba(79, 70, 229, 0.2);">
                                    ${escapedButtonText}
                                </a>
                            </td>
                        </tr>
                    </table>
                `);
                continue;
            }
            

            if (!trimmedLine) {
                if (inParagraph) {
                    htmlParts.push('</p>');
                    inParagraph = false;
                }
                continue;
            }
            
            
            if (trimmedLine.startsWith('🔐')) {
                if (inParagraph) {
                    htmlParts.push('</p>');
                    inParagraph = false;
                }
                const content = trimmedLine.substring(1).trim();
                htmlParts.push(`<div style="margin: 16px 0 8px; font-size: 15px; font-weight: 600; color: #1a1a1a;">🔐 ${escapeHtml(content)}</div>`);
            } else if (trimmedLine.startsWith('🔑')) {
                if (inParagraph) {
                    htmlParts.push('</p>');
                    inParagraph = false;
                }
                const content = trimmedLine.substring(1).trim();
                htmlParts.push(`<div style="margin: 16px 0 8px; font-size: 15px; font-weight: 600; color: #1a1a1a;">🔑 ${escapeHtml(content)}</div>`);
            } else if (trimmedLine.startsWith('Note:')) {
                if (inParagraph) {
                    htmlParts.push('</p>');
                    inParagraph = false;
                }
                const content = trimmedLine.substring(5).trim();
                htmlParts.push(`<div style="margin: 8px 0; padding: 8px 12px; background-color: #FEF3C7; border-left: 3px solid #F59E0B; font-size: 13px; color: #92400E;">Note: ${escapeHtml(content)}</div>`);
            } else {
         
                if (!inParagraph) {
                    htmlParts.push('<p style="margin: 0 0 12px; font-size: 14px; line-height: 1.6; color: #333333;">');
                    inParagraph = true;
                }
                
              
                let htmlLine = escapeHtml(trimmedLine);
                htmlLine = htmlLine.replace(/(https?:\/\/[^\s]+)/g, '<a href="$1" style="color: #4F46E5; text-decoration: underline; word-break: break-all;">$1</a>');
                htmlParts.push(htmlLine);
            }
        }
        

        if (inParagraph) {
            htmlParts.push('</p>');
        }
        
        return htmlParts.join('');
    };
    
    if (isShortCode) {
        
        return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${APP_NAME || "HIVE"}</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f5f5f5;">
    <table role="presentation" style="width: 100%; border-collapse: collapse; background-color: #f5f5f5;">
        <tr>
            <td align="center" style="padding: 40px 20px;">
                <table role="presentation" style="max-width: 600px; width: 100%; border-collapse: collapse; background-color: #ffffff; border-radius: 8px; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);">
                    <tr>
                        <td style="padding: 40px 40px 30px; text-align: center; border-bottom: 1px solid #e5e5e5;">
                            <h1 style="margin: 0; font-size: 32px; font-weight: 700; color: #1a1a1a; letter-spacing: -0.5px;">
                              ${APP_NAME || "HIVE"}
                            </h1>
                            <p style="margin: 8px 0 0; font-size: 14px; color: #666666;">Virtual Office Platform</p>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding: 40px;">
                            <h2 style="margin: 0 0 16px; font-size: 24px; font-weight: 600; color: #1a1a1a;"> ${subject}</h2>
                            <table role="presentation" style="width: 100%; border-collapse: collapse; margin: 32px 0;">
                                <tr>
                                    <td align="center" style="padding: 32px; background-color: #f8f9fa; border-radius: 8px; border: 2px dashed #d1d5db;">
                                        <div style="font-size: 36px; font-weight: 700; letter-spacing: 8px; color: #1a1a1a; font-family: 'Courier New', monospace;">
                                           ${text}
                                        </div>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding: 32px 40px; background-color: #f8f9fa; border-top: 1px solid #e5e5e5; border-radius: 0 0 8px 8px;">
                            <p style="margin: 0 0 8px; font-size: 13px; color: #666666; text-align: center;">
                                &copy; ${new Date().getFullYear()}  ${APP_NAME}. All rights reserved.
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>`;
    } else {
        return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${APP_NAME || "HIVE"}</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f5f5f5;">
    <table role="presentation" style="width: 100%; border-collapse: collapse; background-color: #f5f5f5;">
        <tr>
            <td align="center" style="padding: 40px 20px;">
                <table role="presentation" style="max-width: 600px; width: 100%; border-collapse: collapse; background-color: #ffffff; border-radius: 8px; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);">
                    <tr>
                        <td style="padding: 40px 40px 30px; text-align: center; border-bottom: 1px solid #e5e5e5;">
                            <h1 style="margin: 0; font-size: 28px; font-weight: 700; color: #1a1a1a; letter-spacing: -0.5px;">
                              ${APP_NAME || "HIVE"}
                            </h1>
                            <p style="margin: 8px 0 0; font-size: 13px; color: #666666;">Virtual Office Platform</p>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding: 40px;">
                            <h2 style="margin: 0 0 20px; font-size: 20px; font-weight: 600; color: #1a1a1a;">${subject}</h2>
                            <div style="font-size: 14px; line-height: 1.6; color: #333333;">
                                ${formatText(text)}
                            </div>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding: 32px 40px; background-color: #f8f9fa; border-top: 1px solid #e5e5e5; border-radius: 0 0 8px 8px;">
                            <p style="margin: 0 0 8px; font-size: 12px; color: #666666; text-align: center;">
                                &copy; ${new Date().getFullYear()}  ${APP_NAME}. All rights reserved.
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>`;
    }
}