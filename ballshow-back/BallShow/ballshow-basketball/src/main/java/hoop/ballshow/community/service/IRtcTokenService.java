package hoop.ballshow.community.service;

import hoop.ballshow.community.domain.vo.RtcTokenRequest;
import hoop.ballshow.community.domain.vo.RtcTokenResponse;

public interface IRtcTokenService
{
    RtcTokenResponse createToken(Long userId, RtcTokenRequest request);
}
