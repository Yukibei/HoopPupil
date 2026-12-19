package hoop.ballshow.community.service;

import hoop.ballshow.community.domain.vo.TrtcTokenRequest;
import hoop.ballshow.community.domain.vo.TrtcTokenResponse;

public interface ITrtcTokenService
{
    TrtcTokenResponse createToken(Long userId, TrtcTokenRequest request);
}
