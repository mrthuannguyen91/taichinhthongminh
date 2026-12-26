import PyPDF2
import sys

def main():
    try:
        with open('C:/Users/Admin/Desktop/TÀI CHÍNH THÔNG MINH/Dữ liệu quá khứ/T12-2025.pdf', 'rb') as f:
            reader = PyPDF2.PdfReader(f)
            text = ""
            for page in reader.pages:
                text += page.extract_text() + "\n"
            print("Extracted text:")
            print(text)
    except Exception as e:
        print("Error:", e)

if __name__ == '__main__':
    main()
