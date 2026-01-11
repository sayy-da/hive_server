export const generateOTP = ():string =>{
    return String(Math.floor(Math.random()*1000000))
}