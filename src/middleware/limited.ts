import {AuthRequest, Roles} from "../utils/libTypes.js";
import {Response, NextFunction} from "express";
import {HttpError} from "../errorHandler/HttpError.js";


const REQUESTS_PER_MINUTE_LIMIT = 60;


const NoLimited = [
    Roles.SUPERVISOR,
    Roles.LIBRARIAN,
    Roles.ADMIN,
    // Roles.PREMIUM_USER   // ToDo

];


const requestTracker = new Map<number, number[]>();

export const limited = () => {


    return (req: AuthRequest, res: Response, next: NextFunction) => {
        const userId = req.userId;
        const roles = req.roles || [];
        const currentTime = Date.now();

        const RoleReader = roles.includes(Roles.READER);


        const RolesFree = roles.some(role => NoLimited.includes(role));


        const applyLimit = RoleReader && !RolesFree;

        if (!applyLimit) {
            return next();

        }


        if (!userId) {
            return next();
        }


        const oneMinute = currentTime - 60 * 1000;
        let userRequests = requestTracker.get(userId) || [];

        userRequests = userRequests.filter(timestamp => timestamp > oneMinute);


        if (userRequests.length >= REQUESTS_PER_MINUTE_LIMIT) {

            throw new HttpError(403, "The request limit has been exceeded");
        }


        userRequests.push(currentTime);
        requestTracker.set(userId, userRequests);

        next();
    }
}